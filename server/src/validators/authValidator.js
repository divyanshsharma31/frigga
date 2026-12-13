const { USER_ROLES } = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: { body: 'Request body must be a JSON object.' },
      data: null,
    };
  }

  const errors = {};
  const data = {};

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (name.length > 60) {
    errors.name = 'Name cannot exceed 60 characters.';
  } else {
    data.name = name;
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  } else {
    data.email = email;
  }

  const password = typeof payload.password === 'string' ? payload.password : '';
  if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  } else if (password.length > 100) {
    errors.password = 'Password cannot exceed 100 characters.';
  } else {
    data.password = password;
  }

  if (payload.role === undefined) {
    data.role = 'reporter';
  } else if (typeof payload.role !== 'string' || !USER_ROLES.includes(payload.role)) {
    errors.role = `Role must be one of: ${USER_ROLES.join(', ')}.`;
  } else {
    data.role = payload.role;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

function validateLogin(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: { body: 'Request body must be a JSON object.' },
      data: null,
    };
  }

  const errors = {};
  const data = {};

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  } else {
    data.email = email;
  }

  const password = typeof payload.password === 'string' ? payload.password : '';
  if (!password) {
    errors.password = 'Password is required.';
  } else {
    data.password = password;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

module.exports = {
  validateRegister,
  validateLogin,
};
