import { Request, Response, NextFunction } from 'express';
import { getClientByCode } from '../../services/clients/getClientByCode';
import { logger } from '../../utils/logger';

export async function getClientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { clientCode } = req.params;
    logger.info(`API: Fetching client by code: "${clientCode}"`);

    if (!clientCode) {
      return res.status(400).json({
        success: false,
        error: 'Client code is required.',
      });
    }

    const client = await getClientByCode(clientCode.toUpperCase());
    if (!client) {
      return res.status(404).json({
        success: false,
        error: `Client with code ${clientCode} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: client.id,
        clientCode: client.clientCode,
        name: client.name,
        gmail: client.gmail,
        status: client.status,
        googleConnected: !!client.googleRefreshToken,
        googleEmail: client.googleRefreshToken ? client.gmail : null,
        availabilityWindows: client.availabilityWindows,
        createdAt: client.createdAt,
      },
    });
  } catch (error) {
    logger.error('API Error: Failed to fetch client details', error);
    next(error);
  }
}
