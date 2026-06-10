import { Request, Response, NextFunction } from 'express';
import { syncFromNotion } from '../../services/pipeline/syncFromNotion';
import { logger } from '../../utils/logger';

export async function syncPipelineHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { roleId } = req.body || {};
    logger.info('API: Manual Notion pipeline sync requested');
    const result = await syncFromNotion(roleId);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    logger.error('API Error: Pipeline sync failed', error);
    next(error);
  }
}
