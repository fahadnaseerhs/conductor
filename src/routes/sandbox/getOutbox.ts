import { Request, Response, NextFunction } from 'express';
import { getMockEmailOutbox } from '../../services/notifications/mockEmailOutbox';

export async function getOutboxHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const emails = getMockEmailOutbox();
    return res.status(200).json({ success: true, data: emails });
  } catch (error) {
    next(error);
  }
}
