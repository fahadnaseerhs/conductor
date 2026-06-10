import { Request, Response, NextFunction } from 'express';
import { validateBookingToken } from '../../services/candidates/validateBookingToken';
import { getMockSlotsForClient } from '../../services/booking/getMockSlots';

export async function getSlotsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    await validateBookingToken(token);

    const slots = getMockSlotsForClient();
    return res.status(200).json({ success: true, data: { slots } });
  } catch (error: any) {
    const code = error.code || 'NOT_FOUND';
    const status = code === 'NOT_FOUND' ? 404 : code === 'EXPIRED' ? 410 : 409;
    return res.status(status).json({ success: false, error: error.message, code });
  }
}
