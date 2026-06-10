import { getCandidatesFromNotion } from '../../integrations/notion/getCandidates';
import { getRoleListFromDb } from '../../data/queries/roleQueries';
import { upsertCandidateFromNotionInDb } from '../../data/queries/candidateQueries';
import { handleCandidateApproved } from '../candidates/handleCandidateApproved';
import { APPROVAL_TRIGGER_STAGE } from '../../utils/stageConstants';
import { logger } from '../../utils/logger';

export interface SyncResult {
  synced: number;
  approvalsTriggered: number;
}

export async function syncFromNotion(roleId?: string): Promise<SyncResult> {
  logger.info('Pipeline: Starting Notion → Conductor sync');
  const roles = await getRoleListFromDb();
  const targetRoles = roleId ? roles.filter(r => r.id === roleId) : roles;

  let synced = 0;
  let approvalsTriggered = 0;

  for (const role of targetRoles) {
    if (role.isActive === false) continue;

    const notionCandidates = await getCandidatesFromNotion(role.notionDbId);

    for (const notionCandidate of notionCandidates) {
      if (!notionCandidate.email) {
        logger.warn(`Skipping Notion page ${notionCandidate.notionPageId} — no email`);
        continue;
      }

      const { candidate, previousStage, isNew } = await upsertCandidateFromNotionInDb({
        notionPageId: notionCandidate.notionPageId,
        name: notionCandidate.name,
        email: notionCandidate.email,
        stage: notionCandidate.stage,
        roleId: role.id,
        clientCode: role.clientCode,
      });

      synced++;

      const movedToApproved =
        candidate.stage === APPROVAL_TRIGGER_STAGE &&
        (isNew || (previousStage && previousStage !== APPROVAL_TRIGGER_STAGE));

      if (movedToApproved) {
        const triggered = await handleCandidateApproved(candidate.id);
        if (triggered) approvalsTriggered++;
      }
    }
  }

  logger.info(`Pipeline: Sync complete — ${synced} candidates, ${approvalsTriggered} approvals triggered`);
  return { synced, approvalsTriggered };
}
