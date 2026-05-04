/**
 * middleware/auth.js — JWT authentication & role authorisation (Prisma version)
 *
 * Changes from Mongoose version:
 *   • User.findById(id) → prisma.user.findUnique({ where: { id } })
 *   • user.isActive check preserved
 *   • req.user is now a plain Prisma object (no methods like toPublicJSON)
 *     — serialisation happens in controllers via serializeUser()
 *
 * protect() and authorize() signatures and behaviour: UNCHANGED
 */

const jwt    = require('jsonwebtoken');
const prisma = require('../lib/prisma');

// ─── protect ─────────────────────────────────────────────────────────────────
const protect = async (req, res, next) => {
  try {
    // 1. Extract Bearer token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Please log in.',
      });
    }

    const token = authHeader.split(' ')[1];

    // 2. Verify signature & expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Confirm user still exists and is active
    const user = await prisma.user.findUnique({
      where : { id: decoded.id },
      select: {
        id: true, name: true, email: true,
        role: true, isActive: true, createdAt: true, updatedAt: true,
        // password intentionally excluded
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists or has been deactivated.',
      });
    }

    // 4. Attach to request context
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
    next(error);
  }
};

// ─── authorize ───────────────────────────────────────────────────────────────
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user.role}' is not permitted to perform this action.`,
    });
  }
  next();
};

module.exports = { protect, authorize };
