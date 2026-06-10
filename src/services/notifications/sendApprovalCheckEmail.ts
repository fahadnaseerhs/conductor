import { generateSecureToken } from '../../utils/tokenGenerator';
import { createApprovalActionInDb } from '../../data/queries/approvalActionQueries';
import { createCommunicationLogInDb } from '../../data/queries/communicationLogQueries';
import { pushMockEmail } from './mockEmailOutbox';
import { getBaseUrl } from '../candidates/generateBookingToken';
import { logger } from '../../utils/logger';

const APPROVAL_TTL_HOURS = 48;

export async function sendApprovalCheckEmail(candidate: any) {
  const actionToken = generateSecureToken();
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + APPROVAL_TTL_HOURS);

  await createApprovalActionInDb({
    token: actionToken,
    candidateId: candidate.id,
    expiresAt,
  });

  const baseUrl = getBaseUrl();
  const confirmUrl = `${baseUrl}/api/webhooks/email-action?token=${encodeURIComponent(actionToken)}&action=confirm`;
  const holdUrl = `${baseUrl}/api/webhooks/email-action?token=${encodeURIComponent(actionToken)}&action=hold`;

  const clientName = candidate.client?.name || candidate.clientCode;
  const roleTitle = candidate.role?.title || 'Role';
  const recipient = process.env.TETHR_TEAM_EMAIL || process.env.GMAIL_USER_EMAIL || 'team@tethrhq.com';

  const subject = `Approve scheduling link for ${candidate.name}?`;
  const body = [
    `Candidate ${candidate.name} (${candidate.email}) has been approved for ${clientName} — ${roleTitle}.`,
    '',
    `Confirm: ${confirmUrl}`,
    `Hold: ${holdUrl}`,
    '',
    `This approval request expires in ${APPROVAL_TTL_HOURS} hours.`,
  ].join('\n');

  await createCommunicationLogInDb({
    type: 'EMAIL_APPROVAL',
    recipient,
    subject,
    body,
    clientCode: candidate.clientCode,
    candidateId: candidate.id,
  });

  if (process.env.USE_MOCK_SERVICES === 'true') {
    pushMockEmail({
      type: 'EMAIL_APPROVAL',
      recipient,
      subject,
      body,
      actionLinks: [
        { label: 'Confirm — Send Scheduling Link', url: confirmUrl },
        { label: 'Hold — Do Not Send', url: holdUrl },
      ],
    });
    logger.info(`Mock email: Approval check sent to ${recipient} for ${candidate.name}`);
    return;
  }

  // Real Gmail API integration would go here (Goal 11)
  logger.info(`Approval check email queued for ${recipient} (real Gmail not yet wired)`);
}
