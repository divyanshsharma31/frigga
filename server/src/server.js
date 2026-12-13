const path = require('path');
const dotenv = require('dotenv');
const { createApp } = require('./app');
const { connectDB, disconnectDB } = require('./config/db');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PORT = Number.parseInt(process.env.PORT, 10) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/triagedesk';

async function startServer() {
  try {
    await connectDB(MONGODB_URI);
    console.log('[MongoDB] Connected successfully');

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[Server] TriageDesk API listening on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        console.log('[Server] Closed HTTP server and MongoDB connection.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Startup Error] Failed to initialize TriageDesk server:', error.message);
    process.exit(1);
  }
}

startServer();
