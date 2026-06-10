import { createRoleInDb, getRoleByNotionDbIdFromDb } from '../../data/queries/roleQueries';
import { getClientByCodeFromDb } from '../../data/queries/clientQueries';
import { logger } from '../../utils/logger';

export interface CreateRoleParams {
  clientCode: string;
  title: string;
  notionDbId: string;
}

export async function createRole(params: CreateRoleParams) {
  const clientCode = params.clientCode ? params.clientCode.trim().toUpperCase() : '';
  const title = params.title ? params.title.trim() : '';
  const notionDbId = params.notionDbId ? params.notionDbId.trim() : '';

  logger.info(`Service: Creating role: title="${title}", clientCode="${clientCode}", notionDbId="${notionDbId}"`);

  // --- Validation ---
  if (!clientCode) {
    const err: any = new Error('Client code is required.');
    err.statusCode = 400;
    throw err;
  }

  if (!title) {
    const err: any = new Error('Role title is required.');
    err.statusCode = 400;
    throw err;
  }

  if (!notionDbId) {
    const err: any = new Error('Notion Database ID is required.');
    err.statusCode = 400;
    throw err;
  }

  // Notion DB IDs are 32-character hex strings (without dashes). Allow both dash-separated and raw.
  const cleanedNotionId = notionDbId.replace(/-/g, '');
  if (cleanedNotionId.length !== 32 || !/^[a-fA-F0-9]+$/.test(cleanedNotionId)) {
    const err: any = new Error('Invalid Notion Database ID format. Expected a 32-character hexadecimal string.');
    err.statusCode = 400;
    throw err;
  }

  // --- Business logic checks ---

  // Check client exists
  const client = await getClientByCodeFromDb(clientCode);
  if (!client) {
    const err: any = new Error(`Client "${clientCode}" does not exist.`);
    err.statusCode = 404;
    throw err;
  }

  // Check Notion DB ID is not already mapped to another role
  const existingRole = await getRoleByNotionDbIdFromDb(notionDbId);
  if (existingRole) {
    const err: any = new Error(
      `This Notion Database ID is already linked to role "${existingRole.title}" under client "${existingRole.clientCode}".`
    );
    err.statusCode = 409;
    throw err;
  }

  // --- Create ---
  try {
    const newRole = await createRoleInDb({
      title,
      notionDbId,
      clientCode,
    });

    logger.info(`Service: Successfully created role "${newRole.title}" (ID: ${newRole.id}) for client ${newRole.clientCode}`);
    return newRole;
  } catch (error: any) {
    // Handle Prisma unique constraint violation (belt-and-suspenders)
    if (error.code === 'P2002' && error.meta?.target?.includes('notionDbId')) {
      const err: any = new Error('This Notion Database ID is already linked to another role.');
      err.statusCode = 409;
      throw err;
    }

    // Handle FK violation (client doesn't exist in DB)
    if (error.code === 'P2003') {
      const err: any = new Error(`Client "${clientCode}" does not exist.`);
      err.statusCode = 404;
      throw err;
    }

    logger.error('Service: Error during role creation', error);
    throw error;
  }
}
