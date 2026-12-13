const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const { ApiError } = require('../validators/issueValidator');
const { validateRegister, validateLogin } = require('../validators/authValidator');
const { signAuthToken } = require('../middleware/authMiddleware');

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    createdAt: userDoc.createdAt,
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  const { valid, errors, data } = validateRegister(req.body);
  if (!valid) {
    throw new ApiError(400, 'Registration validation failed.', errors);
  }

  const existing = await User.findOne({ email: data.email }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', {
      email: 'This email is already registered.',
    });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const created = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
    role: data.role,
  });

  const token = signAuthToken(created);
  res.status(201).json({
    data: {
      token,
      user: sanitizeUser(created),
    },
  });
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  const { valid, errors, data } = validateLogin(req.body);
  if (!valid) {
    throw new ApiError(400, 'Login validation failed.', errors);
  }

  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(data.password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user);
  res.status(200).json({
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  res.status(200).json({ data: req.user });
}

/**
 * GET /api/auth/assignable
 */
async function listAssignableUsers(_req, res) {
  const users = await User.find({ role: { $in: ['engineer', 'admin'] } })
    .select('_id name email role')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({ data: users });
}

module.exports = {
  register,
  login,
  getMe,
  listAssignableUsers,
};
