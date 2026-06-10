import { createBookingTokenInDb } from '../../data/queries/tokenQueries';
import { getCandidateByIdFromDb } from '../../data/queries/candidateQueries';
import { updateCandidateStageInDb } from '../../data/queries/candidateQueries';
import { sendSchedulingLink } from '../notifications/sendSchedulingLink';
import { generateSecureToken } from '../../utils/tokenGenerator';
import { logger } from '../../utils/logger';

const TOKEN_TTL_DAYS = 7;

export async function generateBookingToken(candidateId: string) {
  const candidate = await getCandidateByIdFromDb(candidateId);
  if (!candidate) {
    throw new Error('Candidate not found.');
  }

  const token = generateSecureToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + TOKEN_TTL_DAYS);

  await createBookingTokenInDb({
    token,
    candidateId: candidate.id,
    clientCode: candidate.clientCode,
    expiresAt,
  });

  const bookingUrl = `${getBaseUrl()}/booking.html?token=${encodeURIComponent(token)}`;

  await sendSchedulingLink(candidate, bookingUrl, expiresAt);
  await updateCandidateStageInDb(candidateId, 'Link Sent');

  logger.info(`Generated booking token for candidate ${candidateId}, expires ${expiresAt.toISOString()}`);

  return { token, bookingUrl, expiresAt };
}

export function getBaseUrl(): string {
  return process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
}
