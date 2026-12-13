const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const authRoutes = require('./routes/authRoutes');
const issueRoutes = require('./routes/issueRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

function parseAllowedOrigins(originConfig) {
  if (!originConfig) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return originConfig
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Builds and configures the Express application instance without binding a port.
 */
function createApp() {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_ORIGIN);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser tools (curl/Postman/tests) and configured origins
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const readyState = mongoose.connection.readyState;
    res.status(200).json({
      status: 'ok',
      database: DB_STATES[readyState] || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/issues', issueRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
