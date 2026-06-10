import dotenv from 'dotenv';
import path from 'path';
// Load environment variables first
dotenv.config();

import express from 'express';
import cors from 'cors';
import { router as apiRouter } from './routes';
import { errorHandler } from './utils/errorHandler';
import { logger } from './utils/logger';
import prisma from './data/db';
import { startJobScheduler } from './jobs/scheduler';

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for frontend flexibility
app.use(cors());

// Parse JSON request bodies
app.use(express.json());

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, '../public')));

// Register API Routes
app.use('/api', apiRouter);

// Root route redirects to Control Panel dashboard
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Centralized error handler
app.use(errorHandler);

async function bootstrap() {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';
  
  try {
    if (isMockMode) {
      logger.warn('⚠️ USE_MOCK_SERVICES is set to true. Bypassing database connection check on startup.');
      logger.info('Server will operate using temporary in-memory storage for demo purposes.');
    } else {
      logger.info('Connecting to database...');
      await prisma.$connect();
      logger.info('Database connection established successfully.');
    }

    startJobScheduler();

    app.listen(PORT, () => {
      logger.info(`Conductor server is running at http://localhost:${PORT}`);
      logger.info('Mock services status: ' + (isMockMode ? 'ENABLED (Local Mock Mode)' : 'DISABLED (Real APIs enabled)'));
    });
  } catch (error) {
    logger.error('Failed to start Conductor server during bootstrap', error);
    logger.warn('👉 Suggestion: If you do not have PostgreSQL running, set USE_MOCK_SERVICES=true in your .env file to run in offline sandbox mode.');
    process.exit(1);
  }
}

bootstrap();
