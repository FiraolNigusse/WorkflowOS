/**
 * routes/authRoutes.js
 *
 * POST /api/auth/register  → Create account
 * POST /api/auth/login     → Obtain JWT
 * GET  /api/auth/me        → Current user profile (protected)
 */

const express  = require('express');
const { body } = require('express-validator');

const { register, login, getMe } = require('../controllers/authController');
const { protect }                = require('../middleware/auth');
const validate                   = require('../middleware/validate');
const { ROLES }                  = require('../constants/workflow');

const router = express.Router();

// ── Register ─────────────────────────────────────────────────────────────────
router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required.')
      .isLength({ max: 80 }).withMessage('Name cannot exceed 80 characters.'),

    body('email')
      .trim()
      .isEmail().withMessage('Please provide a valid email.')
      .normalizeEmail(),

    body('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),

    body('role')
      .optional()
      .isIn(Object.values(ROLES)).withMessage('Invalid role.'),
  ],
  validate,
  register
);

// ── Login ─────────────────────────────────────────────────────────────────────
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

// ── Me (protected) ────────────────────────────────────────────────────────────
router.get('/me', protect, getMe);

module.exports = router;
