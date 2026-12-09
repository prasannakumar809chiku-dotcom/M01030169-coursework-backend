import express from 'express';
import { requestLogger } from './middleware/logger.js';
import { corsMiddleware } from './middleware/cors.js';
import { createImageRouter } from './middleware/images.js';
import { createLessonsRouter } from './routes/lessons.js';
import { createOrdersRouter } from './routes/orders.js';
import { createTeachersRouter } from './routes/teachers.js';
import { createEnrolmentRouter } from './routes/enrolment.js';

/**
 * Builds and configures the Express application.
 * Database routes are mounted when a database instance is provided.
 */
export function createApp({ allowedOrigins = ['*'], db = null } = {}) {
  const app = express();

  app.use(requestLogger);
  app.use(corsMiddleware(allowedOrigins));
  app.use(express.json());

  // Static lesson images + explicit 404 handler for missing images
  app.use('/images', createImageRouter());

  // Health endpoint for Render and local diagnostics
  app.get('/health', async (req, res) => {
    if (!db) {
      return res.json({ status: 'ok', database: 'not-connected' });
    }

    try {
      await db.command({ ping: 1 });
      return res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      return res.status(503).json({ status: 'error', error: error.message });
    }
  });

  if (db) {
    app.use('/lessons', createLessonsRouter(db));
    app.use('/orders', createOrdersRouter(db));
    app.use('/teachers', createTeachersRouter(db));
    app.use('/enrolment', createEnrolmentRouter(db));
  }

  return app;
}
