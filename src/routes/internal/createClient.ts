import { Request, Response, NextFunction } from 'express';
import { createClient } from '../../services/clients/createClient';
import { logger } from '../../utils/logger';

export async function createClientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, gmail } = req.body;
    logger.info(`API: Creating new client: name="${name}", gmail="${gmail}"`);

    // Let the service validate or throw structured errors,
    // but keep basic guard checks here as well
    if (!name || !gmail) {
      const err: any = new Error('Client name and Gmail address are required.');
      err.statusCode = 400;
      throw err;
    }

    const client = await createClient({ name, gmail });

    return res.status(201).json({
      success: true,
      data: {
        id: client.id,
        clientCode: client.clientCode,
        name: client.name,
        gmail: client.gmail,
        status: client.status,
        createdAt: client.createdAt,
      },
    });
  } catch (error: any) {
    logger.error('API Error: Failed to create client', error);
    
    // Set appropriate status codes for client validation issues
    if (!error.statusCode) {
      const msg = error.message || '';
      const isClientError = msg.includes('required') || 
                            msg.includes('format') || 
                            msg.includes('already exists') ||
                            msg.includes('Invalid');
      error.statusCode = isClientError ? 400 : 500;
    }
    
    next(error);
  }
}
