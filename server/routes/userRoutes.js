/**
 * routes/userRoutes.js — Admin-only user management
 *
 * GET    /api/users            → All users (paginated)
 * GET    /api/users/:id        → Single user
 * PATCH  /api/users/:id/role   → Update role
 * PATCH  /api/users/:id/deactivate → Soft-delete user
 */

const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getAllUsers,
  getUserById,
  updateUserRole,
  deactivateUser,
} = require('../controllers/userController');
const { ROLES } = require('../constants/workflow');

const router = express.Router();

// All user management routes require authentication + Admin role
router.use(protect, authorize(ROLES.ADMIN));

router.get('/',                  getAllUsers);
router.get('/:id',               getUserById);
router.patch('/:id/role',        updateUserRole);
router.patch('/:id/deactivate',  deactivateUser);

module.exports = router;
