import { Request, Response, NextFunction } from 'express';
import { confirmBooking } from '../../services/booking/confirmBooking';

export async function submitBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    const { slotStart, slotEnd } = req.body;

    if (!slotStart || !slotEnd) {
      return res.status(400).json({ success: false, error: 'slotStart and slotEnd are required.' });
    }

    const result = await confirmBooking(token, slotStart, slotEnd);
    return res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    const code = error.code || 'NOT_FOUND';
    const status = code === 'NOT_FOUND' ? 404 : code === 'EXPIRED' ? 410 : 409;
    return res.status(status).json({ success: false, error: error.message, code });
  }
}
