import { Request, Response, NextFunction } from 'express';
import { createRole } from '../../services/roles/createRole';
import { logger } from '../../utils/logger';

export async function createRoleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { clientCode, title, notionDbId } = req.body;
    logger.info(`API: Creating new role: title="${title}", clientCode="${clientCode}", notionDbId="${notionDbId}"`);

    if (!clientCode || !title || !notionDbId) {
      const err: any = new Error('Client code, role title, and Notion Database ID are required.');
      err.statusCode = 400;
      throw err;
    }

    const role = await createRole({ clientCode, title, notionDbId });

    return res.status(201).json({
      success: true,
      data: {
        id: role.id,
        title: role.title,
        notionDbId: role.notionDbId,
        clientCode: role.clientCode,
        isActive: role.isActive,
        createdAt: role.createdAt,
        client: role.client,
      },
    });
  } catch (error: any) {
    logger.error('API Error: Failed to create role', error);

    if (!error.statusCode) {
      const msg = error.message || '';
      const isClientError = msg.includes('required') ||
                            msg.includes('format') ||
                            msg.includes('already linked') ||
                            msg.includes('Invalid') ||
                            msg.includes('does not exist');
      error.statusCode = isClientError ? 400 : 500;
    }

    next(error);
  }
}
