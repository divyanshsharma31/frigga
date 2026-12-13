const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { ApiError } = require('../validators/issueValidator');

function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return 'triagedesk-dev-secret-change-me';
}

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * Verifies the Bearer JWT token and attaches the authenticated user to req.user.
 */
async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required. Please sign in.'));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new ApiError(401, 'Authentication token is missing.'));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub).select('-passwordHash').lean();
    if (!user) {
      return next(new ApiError(401, 'Account associated with this token no longer exists.'));
    }
    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }
    return next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 */
function requireRole(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.')
      );
    }
    return next();
  };
}

module.exports = {
  signAuthToken,
  requireAuth,
  requireRole,
};
