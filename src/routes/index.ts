import { Router } from 'express';
import { getClientListHandler } from './internal/getClientList';
import { createClientHandler } from './internal/createClient';
import { getClientHandler } from './client/getClient';
import { setAvailabilityHandler } from './client/setAvailability';
import { disconnectCalendarHandler } from './client/disconnectCalendar';
import { createRoleHandler } from './internal/createRole';
import { getRoleListHandler } from './internal/getRoleList';
import { getRoleDatabaseHandler } from './internal/getRoleDatabase';
import { syncPipelineHandler } from './internal/syncPipeline';
import { getCandidatesHandler } from './internal/getCandidates';
import { approveCandidateHandler } from './internal/approveCandidate';
import { getCommunicationLogsHandler } from './internal/getCommunicationLogs';
import { upsertNotionCandidateHandler } from './sandbox/upsertNotionCandidate';
import { getOutboxHandler } from './sandbox/getOutbox';
import { emailActionHandler } from './webhooks/emailAction';
import { validateTokenHandler } from './booking/validateToken';
import { getSlotsHandler } from './booking/getSlots';
import { submitBookingHandler } from './booking/submitBooking';

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    mockMode: process.env.USE_MOCK_SERVICES === 'true',
    timestamp: new Date().toISOString(),
  });
});

// Internal / Control Panel Routes — Clients
router.get('/internal/clients', getClientListHandler);
router.post('/internal/clients', createClientHandler);

// Internal / Control Panel Routes — Roles (Goal 2)
router.get('/internal/roles', getRoleListHandler);
router.post('/internal/roles', createRoleHandler);
router.get('/internal/roles/:roleId/database', getRoleDatabaseHandler);

// Internal / Control Panel Routes — Pipeline (Goals 3–5)
router.post('/internal/pipeline/sync', syncPipelineHandler);
router.get('/internal/candidates', getCandidatesHandler);
router.post('/internal/candidates/:candidateId/approve', approveCandidateHandler);
router.get('/internal/communication-logs', getCommunicationLogsHandler);

// Developer Sandbox (mock Notion + mock Gmail)
router.post('/sandbox/notion/upsert', upsertNotionCandidateHandler);
router.get('/sandbox/outbox', getOutboxHandler);

// Webhooks — one-click email actions (Goal 4)
router.get('/webhooks/email-action', emailActionHandler);

// Booking — token validation & slots (Goal 5)
router.get('/booking/validate/:token', validateTokenHandler);
router.get('/booking/slots/:token', getSlotsHandler);
router.post('/booking/confirm/:token', submitBookingHandler);

// Client-facing Routes
router.get('/client/:clientCode', getClientHandler);
router.post('/client/:clientCode/availability', setAvailabilityHandler);
router.post('/client/:clientCode/disconnect-calendar', disconnectCalendarHandler);

export default router;
export { router };

