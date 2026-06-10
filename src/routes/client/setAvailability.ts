import { Request, Response, NextFunction } from 'express';
import prisma from '../../data/db';
import { logger } from '../../utils/logger';

export async function setAvailabilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { clientCode } = req.params;
    const { windows } = req.body;

    logger.info(`API: Setting availability windows for client ${clientCode}`);

    if (!clientCode) {
      return res.status(400).json({ success: false, error: 'Client code is required.' });
    }

    if (!Array.isArray(windows)) {
      return res.status(400).json({ success: false, error: 'Windows must be an array.' });
    }

    // Validate windows
    for (const w of windows) {
      if (typeof w.dayOfWeek !== 'number' || w.dayOfWeek < 0 || w.dayOfWeek > 6) {
        return res.status(400).json({ success: false, error: 'Invalid dayOfWeek. Must be 0-6.' });
      }
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(w.startTime) || !timeRegex.test(w.endTime)) {
        return res.status(400).json({ success: false, error: 'Times must be in HH:MM format.' });
      }
      if (w.startTime >= w.endTime) {
        return res.status(400).json({ success: false, error: 'startTime must be before endTime.' });
      }
    }

    // Lookup client
    const client = await prisma.client.findUnique({
      where: { clientCode: clientCode.toUpperCase() }
    });

    if (!client) {
      return res.status(404).json({ success: false, error: 'Client not found.' });
    }

    // Run in transaction: delete existing and create new
    await prisma.$transaction([
      prisma.availabilityWindow.deleteMany({
        where: { clientCode: client.clientCode }
      }),
      prisma.availabilityWindow.createMany({
        data: windows.map(w => ({
          clientCode: client.clientCode,
          dayOfWeek: w.dayOfWeek,
          startTime: w.startTime,
          endTime: w.endTime
        }))
      })
    ]);

    logger.info(`API: Successfully saved ${windows.length} availability windows for ${clientCode}`);

    return res.status(200).json({
      success: true,
      message: 'Availability windows saved successfully.'
    });
  } catch (error) {
    logger.error('API Error: Failed to save availability windows', error);
    next(error);
  }
}
