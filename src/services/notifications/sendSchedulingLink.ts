import { createCommunicationLogInDb } from '../../data/queries/communicationLogQueries';
import { pushMockEmail } from './mockEmailOutbox';
import { logger } from '../../utils/logger';

export async function sendSchedulingLink(candidate: any, bookingUrl: string, expiresAt: Date) {
  const subject = `Schedule your interview with ${candidate.client?.name || 'Tethr'}`;
  const body = [
    `Hi ${candidate.name},`,
    '',
    `You have been approved for an interview. Please use the link below to pick a time slot:`,
    bookingUrl,
    '',
    `This link expires on ${expiresAt.toLocaleString()} and can only be used once.`,
    '',
    `— Tethr Recruitment`,
  ].join('\n');

  await createCommunicationLogInDb({
    type: 'EMAIL_LINK',
    recipient: candidate.email,
    subject,
    body,
    clientCode: candidate.clientCode,
    candidateId: candidate.id,
  });

  if (process.env.USE_MOCK_SERVICES === 'true') {
    pushMockEmail({
      type: 'EMAIL_LINK',
      recipient: candidate.email,
      subject,
      body,
      actionLinks: [{ label: 'Open Scheduling Page', url: bookingUrl }],
    });
    logger.info(`Mock email: Scheduling link sent to ${candidate.email}`);
    return;
  }

  logger.info(`Scheduling link email queued for ${candidate.email} (real Gmail not yet wired)`);
}
