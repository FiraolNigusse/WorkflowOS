/**
 * routes/requestRoutes.js — Workflow request endpoints
 *
 * POST   /api/requests                    → Create (Requester+)
 * GET    /api/requests                    → List (role-scoped)
 * GET    /api/requests/:id                → Detail with history
 * PATCH  /api/requests/:id               → Edit (owner / Admin, Pending only)
 * PATCH  /api/requests/:id/transition    → Advance workflow status
 * DELETE /api/requests/:id               → Delete (Admin only)
 */

const express  = require('express');
const { body } = require('express-validator');

const { protect, authorize } = require('../middleware/auth');
const validate               = require('../middleware/validate');
const {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  transitionStatus,
  deleteRequest,
} = require('../controllers/requestController');
const { ROLES, STATUS } = require('../constants/workflow');

const router = express.Router();

// All request routes require authentication
router.use(protect);

// ── Create ────────────────────────────────────────────────────────────────────
router.post(
  '/',
  authorize(ROLES.REQUESTER, ROLES.ADMIN),
  [
    body('title')
      .trim()
      .notEmpty().withMessage('Title is required.')
      .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters.'),

    body('description')
      .trim()
      .notEmpty().withMessage('Description is required.')
      .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters.'),

    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High', 'Critical']).withMessage('Invalid priority.'),

    body('tags')
      .optional()
      .isArray().withMessage('Tags must be an array.'),
  ],
  validate,
  createRequest
);

// ── List ──────────────────────────────────────────────────────────────────────
router.get('/', getAllRequests);

// ── Detail ────────────────────────────────────────────────────────────────────
router.get('/:id', getRequestById);

// ── Edit ──────────────────────────────────────────────────────────────────────
router.patch(
  '/:id',
  [
    body('title')
      .optional()
      .trim()
      .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters.'),

    body('description')
      .optional()
      .trim()
      .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters.'),
  ],
  validate,
  updateRequest
);

// ── Transition ────────────────────────────────────────────────────────────────
router.patch(
  '/:id/transition',
  [
    body('toStatus')
      .notEmpty().withMessage('toStatus is required.')
      .isIn(Object.values(STATUS)).withMessage('Invalid target status.'),

    body('comment')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Comment cannot exceed 500 characters.'),
  ],
  validate,
  transitionStatus
);

// ── Delete ────────────────────────────────────────────────────────────────────
router.delete('/:id', authorize(ROLES.ADMIN), deleteRequest);

module.exports = router;
