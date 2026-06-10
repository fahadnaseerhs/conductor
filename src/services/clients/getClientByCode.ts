import { getClientByCodeFromDb } from '../../data/queries/clientQueries';
import { logger } from '../../utils/logger';

export async function getClientByCode(clientCode: string) {
  logger.info(`Service: Fetching client by code: ${clientCode}`);
  
  if (!clientCode) {
    throw new Error('Client code is required.');
  }

  const client = await getClientByCodeFromDb(clientCode);
  if (!client) {
    logger.warn(`Service: Client not found for code: ${clientCode}`);
  }
  
  return client;
}
