import { Request, Response, NextFunction } from 'express';
import { upsertMockNotionCandidate } from '../../integrations/notion/mockNotionStore';
import { getRoleListFromDb } from '../../data/queries/roleQueries';
import { syncFromNotion } from '../../services/pipeline/syncFromNotion';
import { isPipelineStage } from '../../utils/stageConstants';
import { logger } from '../../utils/logger';

export async function upsertNotionCandidateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, roleId, stage } = req.body;
    logger.info(`Sandbox: Upserting mock Notion candidate ${name} → ${stage}`);

    if (!name || !email || !roleId || !stage) {
      return res.status(400).json({ success: false, error: 'Name, email, role, and stage are required.' });
    }

    if (!isPipelineStage(stage) && stage !== 'Screening') {
      return res.status(400).json({ success: false, error: 'Invalid pipeline stage.' });
    }

    const roles = await getRoleListFromDb();
    const role = roles.find(r => r.id === roleId);
    if (!role) {
      return res.status(404).json({ success: false, error: 'Role not found.' });
    }

    const notionPageId = `mock-page-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

    upsertMockNotionCandidate({
      notionPageId,
      notionDbId: role.notionDbId,
      roleId: role.id,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      stage,
    });

    const syncResult = await syncFromNotion(roleId);

    return res.status(200).json({
      success: true,
      data: {
        notionPageId,
        stage,
        syncResult,
      },
    });
  } catch (error) {
    logger.error('Sandbox: Upsert failed', error);
    next(error);
  }
}
