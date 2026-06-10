import { Request, Response, NextFunction } from 'express';
import { getClientListFromDb } from '../../data/queries/clientQueries';
import { logger } from '../../utils/logger';

export async function getClientListHandler(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info('API: Fetching all clients');
    const clients = await getClientListFromDb();
    
    // Format response to include role counts
    const formattedClients = clients.map(client => ({
      id: client.id,
      clientCode: client.clientCode,
      name: client.name,
      gmail: client.gmail,
      status: client.status,
      roleCount: client._count.roles,
      createdAt: client.createdAt,
    }));

    return res.status(200).json({
      success: true,
      data: formattedClients,
    });
  } catch (error) {
    logger.error('API Error: Failed to fetch client list', error);
    next(error);
  }
}
