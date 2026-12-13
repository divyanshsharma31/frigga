const mongoose = require('mongoose');

/**
 * Establishes a MongoDB connection via Mongoose.
 * @param {string} uri MongoDB connection string.
 */
async function connectDB(uri) {
  if (!uri || typeof uri !== 'string') {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
}

/**
 * Closes the active MongoDB connection if connected.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
