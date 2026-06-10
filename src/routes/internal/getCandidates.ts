import { Request, Response, NextFunction } from 'express';
import { getAllCandidatesFromDb } from '../../data/queries/candidateQueries';
import { logger } from '../../utils/logger';

export async function getCandidatesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info('API: Fetching candidate pipeline');
    const candidates = await getAllCandidatesFromDb();
    return res.status(200).json({ success: true, data: candidates });
  } catch (error) {
    logger.error('API Error: Failed to fetch candidates', error);
    next(error);
  }
}
