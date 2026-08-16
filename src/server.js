const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let server;

const startServer = async () => {
  await connectDB();

  server = app.listen(env.PORT, () => {
    console.log(`=================================================`);
    console.log(` Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    console.log(` Swagger Docs available at http://localhost:${env.PORT}/api-docs`);
    console.log(` Health check available at http://localhost:${env.PORT}/health`);
    console.log(`=================================================`);
  });
};

const handleShutdown = async (signal) => {
  console.log(`\n[${signal}] Received shutdown signal. Closing HTTP server...`);
  if (server) {
    server.close(async () => {
      console.log('[Server] Closed HTTP connection pool.');
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]', err);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

startServer();
