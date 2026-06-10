import { Client } from '@notionhq/client';
import { logger } from '../../utils/logger';

let notionClient: Client | null = null;

export function getNotionClient(): Client | null {
  if (process.env.USE_MOCK_SERVICES === 'true') {
    return null;
  }

  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    logger.warn('NOTION_API_KEY is not set. Notion integration disabled.');
    return null;
  }

  if (!notionClient) {
    notionClient = new Client({ auth: apiKey });
    logger.info('Notion SDK client initialized.');
  }

  return notionClient;
}
