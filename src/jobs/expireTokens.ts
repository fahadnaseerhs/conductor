import { expireOldBookingTokensInDb } from '../data/queries/candidateQueries';
import { logger } from '../utils/logger';

export async function runExpireTokensJob() {
  const now = new Date();
  const count = await expireOldBookingTokensInDb(now);
  logger.info(`Job: expireTokens — marked ${count} expired tokens as used`);
  return count;
}
