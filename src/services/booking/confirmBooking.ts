import { validateBookingToken } from '../candidates/validateBookingToken';
import { markBookingTokenUsedInDb } from '../../data/queries/tokenQueries';
import { updateCandidateStageInDb } from '../../data/queries/candidateQueries';
import { pushToNotion } from '../pipeline/pushToNotion';
import { createCommunicationLogInDb } from '../../data/queries/communicationLogQueries';
import { logger } from '../../utils/logger';

export async function confirmBooking(token: string, slotStart: string, slotEnd: string) {
  const validated = await validateBookingToken(token);

  // Mark token used immediately (Goal 5)
  await markBookingTokenUsedInDb(token);

  await updateCandidateStageInDb(validated.candidateId, 'Interview Scheduled');
  await pushToNotion(validated.candidateId, 'Interview Scheduled');

  const candidate = validated.candidate;
  await createCommunicationLogInDb({
    type: 'EMAIL_CONFIRMATION',
    recipient: candidate.email,
    subject: `Interview confirmed — ${new Date(slotStart).toLocaleString()}`,
    body: `Booking confirmed for ${candidate.name} at ${slotStart} - ${slotEnd}`,
    clientCode: validated.clientCode,
    candidateId: validated.candidateId,
  });

  logger.info(`Booking confirmed for candidate ${validated.candidateId}, token marked used`);

  return {
    candidateId: validated.candidateId,
    clientCode: validated.clientCode,
    slotStart,
    slotEnd,
    stage: 'Interview Scheduled',
  };
}
