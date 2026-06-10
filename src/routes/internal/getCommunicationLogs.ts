import { Request, Response, NextFunction } from 'express';
import { getCommunicationLogsFromDb } from '../../data/queries/communicationLogQueries';
import { logger } from '../../utils/logger';

export async function getCommunicationLogsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info('API: Fetching communication logs');
    const logs = await getCommunicationLogsFromDb();
    return res.status(200).json({ success: true, data: logs });
  } catch (error) {
    logger.error('API Error: Failed to fetch communication logs', error);
    next(error);
  }
}
