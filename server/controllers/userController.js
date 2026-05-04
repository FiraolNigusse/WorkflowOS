/**
 * controllers/userController.js — User management, Admin only (Prisma version)
 *
 * Changes from Mongoose version:
 *   • User.find()         → prisma.user.findMany()
 *   • User.findById()     → prisma.user.findUnique({ where: { id } })
 *   • findByIdAndUpdate() → prisma.user.update()
 *   • _id references      → id
 *   • serializeUser()     adds _id alias for frontend compatibility
 *
 * Business logic: UNCHANGED
 */

const prisma = require('../lib/prisma');
const { ROLES } = require('../constants/workflow');
const { serializeUser } = require('../utils/serialize');

// ─── GET /api/users ───────────────────────────────────────────────────────────
const getAllUsers = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const skip  = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take  : limit,
        select: {
          id: true, name: true, email: true,
          role: true, isActive: true, createdAt: true, updatedAt: true,
          // password intentionally excluded
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);

    res.json({
      success: true,
      data   : users.map(serializeUser),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/users/:id ───────────────────────────────────────────────────────
const getUserById = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where : { id: req.params.id },
      select: {
        id: true, name: true, email: true,
        role: true, isActive: true, createdAt: true, updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/users/:id/role ────────────────────────────────────────────────
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!Object.values(ROLES).includes(role)) {
      return res.status(422).json({
        success: false,
        message: `Invalid role. Must be one of: ${Object.values(ROLES).join(', ')}.`,
      });
    }

    const user = await prisma.user.update({
      where : { id: req.params.id },
      data  : { role },
      select: {
        id: true, name: true, email: true,
        role: true, isActive: true, createdAt: true, updatedAt: true,
      },
    }).catch(() => null);  // returns null if record not found

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

// ─── PATCH /api/users/:id/deactivate ──────────────────────────────────────────
const deactivateUser = async (req, res, next) => {
  try {
    // Prevent admins from deactivating themselves
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    const user = await prisma.user.update({
      where : { id: req.params.id },
      data  : { isActive: false },
      select: {
        id: true, name: true, email: true,
        role: true, isActive: true, createdAt: true, updatedAt: true,
      },
    }).catch(() => null);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, message: 'User deactivated.', data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, updateUserRole, deactivateUser };
