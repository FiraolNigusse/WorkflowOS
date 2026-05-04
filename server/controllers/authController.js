/**
 * controllers/authController.js — Authentication handlers (Prisma version)
 *
 * Changes from Mongoose version:
 *   • User.create() → prisma.user.create()
 *   • User.findOne({ email }) → prisma.user.findUnique({ where: { email } })
 *   • Password hashing moved here (was Mongoose pre-save hook)
 *   • comparePassword moved to utils/password.js (was model method)
 *   • toPublicJSON moved to utils/serialize.js (was model method)
 *   • _id alias added by serializeUser()
 *
 * Business logic: UNCHANGED
 */

const prisma         = require('../lib/prisma');
const generateToken  = require('../utils/generateToken');
const { hashPassword, comparePassword } = require('../utils/password');
const { serializeUser } = require('../utils/serialize');

// ─── Helper: Build auth response ─────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user.id);           // use `id` (Prisma), not `_id`
  res.status(statusCode).json({
    success: true,
    token,
    user: serializeUser(user),
  });
};

// ─── POST /api/auth/register ──────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Prevent self-assignment of Admin through the public endpoint
    const safeRole = role === 'Admin' ? 'Requester' : (role || 'Requester');

    // Hash password before storing (replaces Mongoose pre-save hook)
    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: safeRole },
    });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // findUnique replaces findOne({ email }).select('+password')
    // Password is always present in Prisma (no select:false), so we
    // must be careful never to return it — serializeUser() strips it.
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await comparePassword(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  // req.user is populated by the protect middleware
  res.json({ success: true, user: serializeUser(req.user) });
};

module.exports = { register, login, getMe };
