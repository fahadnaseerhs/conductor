import { Request, Response, NextFunction } from 'express';
import { getRoleListFromDb } from '../../data/queries/roleQueries';
import { logger } from '../../utils/logger';

export async function getRoleListHandler(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info('API: Fetching all roles');
    const roles = await getRoleListFromDb();

    return res.status(200).json({
      success: true,
      data: roles,
    });
  } catch (error: any) {
    logger.error('API Error: Failed to fetch roles', error);
    error.statusCode = 500;
    next(error);
  }
}
