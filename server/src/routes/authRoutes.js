const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const {
  register,
  login,
  getMe,
  listAssignableUsers,
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', asyncHandler(register));
router.post('/login', asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(getMe));
router.get(
  '/assignable',
  requireAuth,
  requireRole('engineer', 'admin'),
  asyncHandler(listAssignableUsers)
);

module.exports = router;
