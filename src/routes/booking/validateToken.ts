import { Request, Response, NextFunction } from 'express';
import { validateBookingToken } from '../../services/candidates/validateBookingToken';

export async function validateTokenHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    const validated = await validateBookingToken(token);
    const c = validated.candidate;

    return res.status(200).json({
      success: true,
      data: {
        candidateName: c.name,
        candidateEmail: c.email,
        clientName: c.client?.name || validated.clientCode,
        clientCode: validated.clientCode,
        roleTitle: c.role?.title || 'Interview',
        stage: c.stage,
      },
    });
  } catch (error: any) {
    const code = error.code || 'NOT_FOUND';
    const status = code === 'NOT_FOUND' ? 404 : code === 'EXPIRED' ? 410 : 409;
    return res.status(status).json({ success: false, error: error.message, code });
  }
}
