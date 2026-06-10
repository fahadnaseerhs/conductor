import { Request, Response, NextFunction } from 'express';
import { getCandidateByIdFromDb, updateCandidateStageInDb } from '../../data/queries/candidateQueries';
import { handleCandidateApproved } from '../../services/candidates/handleCandidateApproved';
import { logger } from '../../utils/logger';

export async function approveCandidateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { candidateId } = req.params;
    logger.info(`API: Manual approval trigger for candidate ${candidateId}`);

    const candidate = await getCandidateByIdFromDb(candidateId);
    if (!candidate) {
      return res.status(404).json({ success: false, error: 'Candidate not found.' });
    }

    await updateCandidateStageInDb(candidateId, 'Approved');
    const triggered = await handleCandidateApproved(candidateId);

    return res.status(200).json({
      success: true,
      data: { candidateId, approvalEmailSent: triggered },
    });
  } catch (error) {
    logger.error('API Error: Approve candidate failed', error);
    next(error);
  }
}
