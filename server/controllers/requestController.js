/**
 * controllers/requestController.js — Workflow request handlers (Prisma version)
 *
 * Changes from Mongoose version:
 *   • All Mongoose model calls → prisma.request.* / prisma.workflowHistory.*
 *   • populate() → Prisma `include` with explicit field selection
 *   • _id comparisons → id comparisons (both are plain strings)
 *   • tags stored as JSON string; serializeRequest() parses on the way out
 *   • stringifyTags() serialises arrays on the way in
 *   • Cascade delete of WorkflowHistory rows handled by Prisma schema
 *     (onDelete: Cascade) — no manual deleteMany needed for history
 *
 * Business logic (workflow state machine, role gates): UNCHANGED
 */

const prisma          = require('../lib/prisma');
const { ROLES, STATUS } = require('../constants/workflow');
const { canTransition, getStageForStatus } = require('../utils/workflowEngine');
const { serializeRequest, stringifyTags }  = require('../utils/serialize');

// ─── Shared include config: populate relations ────────────────────────────────
const REQUEST_INCLUDE = {
  createdBy       : { select: { id:true, name:true, email:true, role:true } },
  assignedReviewer: { select: { id:true, name:true, email:true } },
  assignedApprover: { select: { id:true, name:true, email:true } },
};

const REQUEST_INCLUDE_WITH_HISTORY = {
  ...REQUEST_INCLUDE,
  history: {
    orderBy: { createdAt: 'asc' },
    include: {
      actor: { select: { id:true, name:true, email:true, role:true } },
    },
  },
};

// ─── POST /api/requests ───────────────────────────────────────────────────────
const createRequest = async (req, res, next) => {
  try {
    const { title, description, priority, tags } = req.body;

    const request = await prisma.request.create({
      data: {
        title,
        description,
        priority    : priority || 'Medium',
        tags        : stringifyTags(tags),
        createdById : req.user.id,            // `id` not `_id`
      },
      include: REQUEST_INCLUDE,
    });

    // Write initial audit log entry
    await prisma.workflowHistory.create({
      data: {
        requestId : request.id,
        actorId   : req.user.id,
        fromStatus: null,
        toStatus  : STATUS.PENDING,
        comment   : 'Request created.',
      },
    });

    res.status(201).json({ success: true, data: serializeRequest(request) });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/requests ────────────────────────────────────────────────────────
const getAllRequests = async (req, res, next) => {
  try {
    const { status, stage, priority, page = 1, limit = 20 } = req.query;

    // Build `where` filter
    const where = {};
    if (status)   where.status   = status;
    if (stage)    where.stage    = stage;
    if (priority) where.priority = priority;

    // Requesters only see their own requests
    if (req.user.role === ROLES.REQUESTER) {
      where.createdById = req.user.id;
    }

    const skip = (Math.max(1, parseInt(page)) - 1) * Math.min(50, parseInt(limit));
    const take = Math.min(50, parseInt(limit));

    const [requests, total] = await Promise.all([
      prisma.request.findMany({
        where,
        include : REQUEST_INCLUDE,
        orderBy : { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.request.count({ where }),
    ]);

    res.json({
      success: true,
      data   : requests.map(serializeRequest),
      pagination: {
        page : parseInt(page),
        limit: take,
        total,
        pages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/requests/:id ────────────────────────────────────────────────────
const getRequestById = async (req, res, next) => {
  try {
    const request = await prisma.request.findUnique({
      where  : { id: req.params.id },
      include: REQUEST_INCLUDE_WITH_HISTORY,
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Requesters may only view their own requests
    if (
      req.user.role === ROLES.REQUESTER &&
      request.createdById !== req.user.id
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, data: serializeRequest(request) });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/requests/:id ──────────────────────────────────────────────────
const updateRequest = async (req, res, next) => {
  try {
    const existing = await prisma.request.findUnique({ where: { id: req.params.id } });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Only the original requester or an admin can edit
    const isOwner = existing.createdById === req.user.id;
    if (!isOwner && req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Editing is only allowed while still Pending
    if (existing.status !== STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: 'Only Pending requests can be edited.',
      });
    }

    const { title, description, priority, tags } = req.body;

    const updated = await prisma.request.update({
      where: { id: req.params.id },
      data : {
        ...(title       && { title }),
        ...(description && { description }),
        ...(priority    && { priority }),
        ...(tags        && { tags: stringifyTags(tags) }),
      },
      include: REQUEST_INCLUDE,
    });

    res.json({ success: true, data: serializeRequest(updated) });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/requests/:id/transition ──────────────────────────────────────
const transitionStatus = async (req, res, next) => {
  try {
    const { toStatus, comment } = req.body;

    const request = await prisma.request.findUnique({ where: { id: req.params.id } });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // 1. Validate state-machine transition
    const { allowed, reason } = canTransition(request.status, toStatus);
    if (!allowed) {
      return res.status(400).json({ success: false, message: reason });
    }

    // 2. Validate actor's role for this transition
    const ROLE_GATES = {
      [STATUS.IN_REVIEW]: [ROLES.REVIEWER, ROLES.ADMIN],
      [STATUS.APPROVED] : [ROLES.APPROVER, ROLES.ADMIN],
      [STATUS.REJECTED] : [ROLES.APPROVER, ROLES.ADMIN],
      [STATUS.ARCHIVED] : [ROLES.ADMIN],
    };

    const permittedRoles = ROLE_GATES[toStatus] || [];
    if (!permittedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Your role (${req.user.role}) cannot set status to '${toStatus}'.`,
      });
    }

    const fromStatus = request.status;

    // 3. Build the data update
    const updateData = {
      status: toStatus,
      stage : getStageForStatus(toStatus),
      ...(toStatus === STATUS.IN_REVIEW && { assignedReviewerId: req.user.id }),
      ...((toStatus === STATUS.APPROVED || toStatus === STATUS.REJECTED) && {
        assignedApproverId: req.user.id,
      }),
    };

    // 4. Apply transition and log history atomically
    const [updated] = await prisma.$transaction([
      prisma.request.update({
        where  : { id: req.params.id },
        data   : updateData,
        include: REQUEST_INCLUDE,
      }),
      prisma.workflowHistory.create({
        data: {
          requestId : req.params.id,
          actorId   : req.user.id,
          fromStatus,
          toStatus,
          comment   : comment || '',
        },
      }),
    ]);

    res.json({ success: true, data: serializeRequest(updated) });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/requests/:id ─────────────────────────────────────────────────
const deleteRequest = async (req, res, next) => {
  try {
    const existing = await prisma.request.findUnique({ where: { id: req.params.id } });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // WorkflowHistory rows are cascade-deleted by the DB (onDelete: Cascade in schema)
    await prisma.request.delete({ where: { id: req.params.id } });

    res.json({ success: true, message: 'Request and its history have been deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  transitionStatus,
  deleteRequest,
};
