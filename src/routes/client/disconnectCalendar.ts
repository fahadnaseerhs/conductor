import { Request, Response, NextFunction } from 'express';
import prisma from '../../data/db';
import { logger } from '../../utils/logger';

export async function disconnectCalendarHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { clientCode } = req.params;
    logger.info(`API: Disconnecting Google Calendar for client ${clientCode}`);

    if (!clientCode) {
      return res.status(400).json({ success: false, error: 'Client code is required.' });
    }

    const client = await prisma.client.findUnique({
      where: { clientCode: clientCode.toUpperCase() }
    });

    if (!client) {
      return res.status(404).json({ success: false, error: 'Client not found.' });
    }

    // Clear Google tokens
    await prisma.client.update({
      where: { clientCode: client.clientCode },
      data: {
        googleAccessToken: null,
        googleRefreshToken: null,
        googleTokenExpiry: null
      }
    });

    logger.info(`API: Successfully disconnected Google Calendar for ${clientCode}`);

    return res.status(200).json({
      success: true,
      message: 'Google Calendar disconnected successfully.'
    });
  } catch (error) {
    logger.error('API Error: Failed to disconnect Google Calendar', error);
    next(error);
  }
}
