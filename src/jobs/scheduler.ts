import cron from 'node-cron';
import { runExpireTokensJob } from './expireTokens';
import { logger } from '../utils/logger';

export function startJobScheduler() {
  // Every hour — mark 7-day-old unused tokens as expired (Goal 12 partial)
  cron.schedule('0 * * * *', () => {
    runExpireTokensJob().catch(err => logger.error('expireTokens job failed', err));
  });

  logger.info('Job scheduler started (expireTokens: hourly)');
}
