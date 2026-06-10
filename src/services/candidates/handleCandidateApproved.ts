import { getCandidateByIdFromDb } from '../../data/queries/candidateQueries';
import { hasPendingApprovalForCandidate } from '../../data/queries/approvalActionQueries';
import { sendApprovalCheckEmail } from '../notifications/sendApprovalCheckEmail';
import { logger } from '../../utils/logger';

export async function handleCandidateApproved(candidateId: string): Promise<boolean> {
  const candidate = await getCandidateByIdFromDb(candidateId);
  if (!candidate) {
    logger.warn(`handleCandidateApproved: Candidate ${candidateId} not found`);
    return false;
  }

  if (candidate.stage !== 'Approved') {
    logger.info(`handleCandidateApproved: Candidate ${candidateId} is not Approved — skipping`);
    return false;
  }

  const alreadyPending = await hasPendingApprovalForCandidate(candidateId);
  if (alreadyPending) {
    logger.info(`handleCandidateApproved: Approval email already pending for ${candidateId}`);
    return false;
  }

  await sendApprovalCheckEmail(candidate);
  logger.info(`handleCandidateApproved: Sent Confirm/Hold email for ${candidate.name}`);
  return true;
}
