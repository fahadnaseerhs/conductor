import {
  getApprovalActionByTokenFromDb,
  resolveApprovalActionInDb,
} from '../../data/queries/approvalActionQueries';
import { getCandidateByIdFromDb } from '../../data/queries/candidateQueries';
import { generateBookingToken } from './generateBookingToken';
import { createCommunicationLogInDb } from '../../data/queries/communicationLogQueries';
import { logger } from '../../utils/logger';

export async function processApprovalAction(token: string, action: 'confirm' | 'hold') {
  const record = await getApprovalActionByTokenFromDb(token);
  if (!record) {
    throw Object.assign(new Error('Invalid or expired approval link.'), { statusCode: 404 });
  }

  if (record.resolved) {
    throw Object.assign(new Error(`This approval link was already used (${record.resolution}).`), { statusCode: 409 });
  }

  if (new Date(record.expiresAt) < new Date()) {
    throw Object.assign(new Error('This approval link has expired.'), { statusCode: 410 });
  }

  const resolution = action === 'confirm' ? 'CONFIRM' : 'HOLD';
  await resolveApprovalActionInDb(token, resolution);

  if (action === 'hold') {
    const candidate = record.candidate || await getCandidateByIdFromDb(record.candidateId);
    await createCommunicationLogInDb({
      type: 'SYSTEM_ERROR',
      recipient: process.env.TETHR_TEAM_EMAIL || 'team@tethrhq.com',
      subject: `Scheduling held for ${candidate?.name || record.candidateId}`,
      body: `Team member clicked Hold for candidate ${record.candidateId}. No scheduling link was sent.`,
      candidateId: record.candidateId,
    });
    logger.info(`Approval HOLD recorded for candidate ${record.candidateId}`);
    return { action: 'hold', candidateId: record.candidateId };
  }

  const booking = await generateBookingToken(record.candidateId);
  logger.info(`Approval CONFIRM processed — booking token generated for ${record.candidateId}`);
  return { action: 'confirm', candidateId: record.candidateId, bookingUrl: booking.bookingUrl };
}
