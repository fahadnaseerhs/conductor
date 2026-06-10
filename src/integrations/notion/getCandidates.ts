import { getNotionClient } from './notionClient';
import { getMockNotionCandidatesByDbId } from './mockNotionStore';
import { logger } from '../../utils/logger';

export interface NotionCandidateRecord {
  notionPageId: string;
  notionDbId: string;
  name: string;
  email: string;
  stage: string;
}

function extractTitle(prop: any): string {
  if (!prop || prop.type !== 'title' || !prop.title?.length) return '';
  return prop.title.map((t: any) => t.plain_text).join('');
}

function extractEmail(prop: any): string {
  if (!prop || prop.type !== 'email') return '';
  return (prop.email || '').toLowerCase();
}

function extractSelect(prop: any): string {
  if (!prop || prop.type !== 'select' || !prop.select) return 'Approved';
  return prop.select.name || 'Approved';
}

export async function getCandidatesFromNotion(notionDbId: string): Promise<NotionCandidateRecord[]> {
  if (process.env.USE_MOCK_SERVICES === 'true') {
    logger.debug(`Mock Notion: Reading candidates from DB ${notionDbId}`);
    return getMockNotionCandidatesByDbId(notionDbId).map(c => ({
      notionPageId: c.notionPageId,
      notionDbId: c.notionDbId,
      name: c.name,
      email: c.email,
      stage: c.stage,
    }));
  }

  const client = getNotionClient();
  if (!client) {
    logger.warn('Notion client unavailable — returning empty candidate list.');
    return [];
  }

  logger.info(`Notion: Querying database ${notionDbId}`);
  const response = await client.databases.query({ database_id: notionDbId });
  const records: NotionCandidateRecord[] = [];

  for (const page of response.results) {
    if (!('properties' in page)) continue;
    const props = page.properties as Record<string, any>;

    const name =
      extractTitle(props.Name) ||
      extractTitle(props.name) ||
      extractTitle(props.Candidate) ||
      'Unknown';

    const email =
      extractEmail(props.Email) ||
      extractEmail(props.email) ||
      '';

    const stage =
      extractSelect(props.Stage) ||
      extractSelect(props.stage) ||
      extractSelect(props.Status) ||
      'Approved';

    records.push({
      notionPageId: page.id,
      notionDbId,
      name,
      email,
      stage,
    });
  }

  return records;
}
