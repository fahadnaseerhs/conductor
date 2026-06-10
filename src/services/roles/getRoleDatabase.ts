import { getRoleByIdFromDb } from '../../data/queries/roleQueries';
import { logger } from '../../utils/logger';

/**
 * Zone 1 Lookup: getRoleDatabase
 * 
 * Given a role ID from our internal system, returns the connected 
 * Notion database ID. This is the critical link that enables the 
 * system to know which Notion board corresponds to a role — which 
 * in turn maps to a specific client's calendar and credentials.
 * 
 * Usage:
 *   const notionDbId = await getRoleDatabase('role-uuid-here');
 *   // Now use notionDbId to query the Notion SDK
 * 
 * @param roleId - Internal role UUID
 * @returns The Notion database ID string, or null if the role is not found or inactive
 */
export async function getRoleDatabase(roleId: string): Promise<string | null> {
  logger.info(`Zone 1 Lookup: Resolving Notion database ID for role: ${roleId}`);

  if (!roleId) {
    logger.warn('Zone 1 Lookup: getRoleDatabase called with empty roleId');
    return null;
  }

  const role = await getRoleByIdFromDb(roleId);

  if (!role) {
    logger.warn(`Zone 1 Lookup: Role not found for ID: ${roleId}`);
    return null;
  }

  if (role.isActive === false) {
    logger.warn(`Zone 1 Lookup: Role ${roleId} is deactivated`);
    return null;
  }

  logger.info(`Zone 1 Lookup: Resolved role "${role.title}" → Notion DB: ${role.notionDbId}`);
  return role.notionDbId;
}

/**
 * Get the full role context including client information.
 * Useful when you need to know not just the Notion DB but also 
 * which client owns the role (for calendar/credential lookups).
 * 
 * @param roleId - Internal role UUID
 * @returns Full role object including client details, or null
 */
export async function getRoleDatabaseWithContext(roleId: string) {
  logger.info(`Zone 1 Lookup: Resolving full context for role: ${roleId}`);

  if (!roleId) {
    logger.warn('Zone 1 Lookup: getRoleDatabaseWithContext called with empty roleId');
    return null;
  }

  const role = await getRoleByIdFromDb(roleId);

  if (!role) {
    logger.warn(`Zone 1 Lookup: Role not found for ID: ${roleId}`);
    return null;
  }

  if (role.isActive === false) {
    logger.warn(`Zone 1 Lookup: Role ${roleId} is deactivated`);
    return null;
  }

  logger.info(`Zone 1 Lookup: Full context resolved for role "${role.title}" (client: ${role.clientCode})`);
  return {
    roleId: role.id,
    title: role.title,
    notionDbId: role.notionDbId,
    clientCode: role.clientCode,
    client: role.client,
  };
}
