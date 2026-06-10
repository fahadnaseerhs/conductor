import { Request, Response, NextFunction } from 'express';
import { getRoleDatabase, getRoleDatabaseWithContext } from '../../services/roles/getRoleDatabase';
import { logger } from '../../utils/logger';

export async function getRoleDatabaseHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { roleId } = req.params;
    const { full } = req.query; // ?full=true returns full context with client info

    logger.info(`API: Looking up Notion database for role: ${roleId}`);

    if (!roleId) {
      const err: any = new Error('Role ID is required.');
      err.statusCode = 400;
      throw err;
    }

    if (full === 'true') {
      const context = await getRoleDatabaseWithContext(roleId);
      if (!context) {
        const err: any = new Error(`Role "${roleId}" not found or inactive.`);
        err.statusCode = 404;
        throw err;
      }

      return res.status(200).json({
        success: true,
        data: context,
      });
    }

    const notionDbId = await getRoleDatabase(roleId);
    if (!notionDbId) {
      const err: any = new Error(`Role "${roleId}" not found or inactive.`);
      err.statusCode = 404;
      throw err;
    }

    return res.status(200).json({
      success: true,
      data: { notionDbId },
    });
  } catch (error: any) {
    logger.error('API Error: Failed to look up role database', error);
    if (!error.statusCode) error.statusCode = 500;
    next(error);
  }
}
