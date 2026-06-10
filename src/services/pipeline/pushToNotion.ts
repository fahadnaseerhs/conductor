import { updateCandidateStageInNotion } from '../../integrations/notion/updateCandidateStage';
import { getCandidateByIdFromDb } from '../../data/queries/candidateQueries';
import { NOTION_WRITABLE_STAGES } from '../../utils/stageConstants';
import { logger } from '../../utils/logger';

export async function pushToNotion(candidateId: string, stage: string): Promise<void> {
  if (!(NOTION_WRITABLE_STAGES as readonly string[]).includes(stage)) {
    logger.warn(`pushToNotion: Stage "${stage}" is not writable to Notion — skipped`);
    return;
  }

  const candidate = await getCandidateByIdFromDb(candidateId);
  if (!candidate) {
    throw new Error(`Candidate ${candidateId} not found`);
  }

  if (!candidate.notionPageId) {
    logger.warn(`Candidate ${candidateId} has no notionPageId — cannot push to Notion`);
    return;
  }

  logger.info(`Pipeline: Pushing stage "${stage}" to Notion for ${candidate.name}`);
  await updateCandidateStageInNotion(candidate.notionPageId, stage);
}
