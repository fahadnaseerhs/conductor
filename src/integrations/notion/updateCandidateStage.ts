import { getNotionClient } from './notionClient';
import { updateMockNotionCandidateStage } from './mockNotionStore';
import { logger } from '../../utils/logger';
import { NOTION_WRITABLE_STAGES } from '../../utils/stageConstants';

export async function updateCandidateStageInNotion(
  notionPageId: string,
  stage: string
): Promise<void> {
  if (!(NOTION_WRITABLE_STAGES as readonly string[]).includes(stage)) {
    logger.warn(`Skipping Notion write for non-writable stage: ${stage}`);
    return;
  }

  if (process.env.USE_MOCK_SERVICES === 'true') {
    logger.info(`Mock Notion: Updating page ${notionPageId} → stage "${stage}"`);
    updateMockNotionCandidateStage(notionPageId, stage);
    return;
  }

  const client = getNotionClient();
  if (!client) {
    throw new Error('Notion client is not configured.');
  }

  logger.info(`Notion: Writing stage "${stage}" to page ${notionPageId}`);
  await client.pages.update({
    page_id: notionPageId,
    properties: {
      Stage: { select: { name: stage } },
    },
  });
}
