import prisma from '../db';
import { logger } from '../../utils/logger';
import { mockClientsMemoryStore } from './clientQueries';

export interface CreateRoleInput {
  title: string;
  notionDbId: string;
  clientCode: string;
}

// In-memory roles mock store
export const mockRolesMemoryStore: any[] = [];

// Seed a default role for SynAck so Developer Sandbox works out of the box
const SEED_ROLE_ID = 'seed-role-synack-001';
const SEED_NOTION_DB_ID = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6';

const seedRole = {
  id: SEED_ROLE_ID,
  title: 'Senior Backend Engineer',
  notionDbId: SEED_NOTION_DB_ID,
  clientCode: 'CLI-001',
  isActive: true,
  createdAt: new Date(),
  client: { clientCode: 'CLI-001', name: 'SynAck' },
};

mockRolesMemoryStore.push(seedRole);

// Link seed role to the seeded SynAck client (clientQueries loads first via imports)
const seedClient = mockClientsMemoryStore.find(c => c.clientCode === 'CLI-001');
if (seedClient) {
  seedClient.roles = [seedRole];
}

export async function createRoleInDb(data: CreateRoleInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    // Validate that client exists
    const client = mockClientsMemoryStore.find(
      c => c.clientCode === data.clientCode.toUpperCase()
    );
    if (!client) {
      const err: any = new Error(`Client with code "${data.clientCode}" not found.`);
      err.code = 'P2003'; // FK constraint simulation
      throw err;
    }

    // Check unique notionDbId constraint
    const existsNotionId = mockRolesMemoryStore.some(
      r => r.notionDbId === data.notionDbId
    );
    if (existsNotionId) {
      const err: any = new Error('Unique constraint failed on notionDbId');
      err.code = 'P2002';
      err.meta = { target: ['notionDbId'] };
      throw err;
    }

    logger.info(`Mock Database: Creating role "${data.title}" for client ${data.clientCode} in memory`);
    const newRole = {
      id: Math.random().toString(36).substring(2, 11),
      title: data.title,
      notionDbId: data.notionDbId,
      clientCode: data.clientCode.toUpperCase(),
      isActive: true,
      createdAt: new Date(),
      client: {
        clientCode: client.clientCode,
        name: client.name,
      },
    };
    mockRolesMemoryStore.push(newRole);

    // Also push into the client's roles array for cross-reference
    if (!client.roles) client.roles = [];
    client.roles.push(newRole);

    return newRole;
  }

  logger.info(`Database: Creating role "${data.title}" for client ${data.clientCode} in PostgreSQL`);
  return prisma.role.create({
    data: {
      title: data.title,
      notionDbId: data.notionDbId,
      clientCode: data.clientCode.toUpperCase(),
      isActive: true,
    },
    include: {
      client: {
        select: { clientCode: true, name: true },
      },
    },
  });
}

export async function getRoleListFromDb() {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug('Mock Database: Fetching all roles from memory');
    return mockRolesMemoryStore.filter(r => r.isActive !== false);
  }

  logger.debug('Database: Fetching all roles from PostgreSQL');
  return prisma.role.findMany({
    where: { isActive: true },
    include: {
      client: {
        select: { clientCode: true, name: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getRoleByIdFromDb(roleId: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug(`Mock Database: Fetching role by ID: ${roleId} from memory`);
    return mockRolesMemoryStore.find(r => r.id === roleId) || null;
  }

  logger.debug(`Database: Fetching role by ID: ${roleId} from PostgreSQL`);
  return prisma.role.findUnique({
    where: { id: roleId },
    include: {
      client: {
        select: { clientCode: true, name: true },
      },
    },
  });
}

export async function getRoleByNotionDbIdFromDb(notionDbId: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug(`Mock Database: Fetching role by Notion DB ID: ${notionDbId} from memory`);
    return mockRolesMemoryStore.find(r => r.notionDbId === notionDbId) || null;
  }

  logger.debug(`Database: Fetching role by Notion DB ID: ${notionDbId} from PostgreSQL`);
  return prisma.role.findUnique({
    where: { notionDbId },
    include: {
      client: {
        select: { clientCode: true, name: true },
      },
    },
  });
}

export async function getRolesByClientCodeFromDb(clientCode: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug(`Mock Database: Fetching roles for client ${clientCode} from memory`);
    return mockRolesMemoryStore.filter(
      r => r.clientCode === clientCode.toUpperCase() && r.isActive !== false
    );
  }

  logger.debug(`Database: Fetching roles for client ${clientCode} from PostgreSQL`);
  return prisma.role.findMany({
    where: { clientCode: clientCode.toUpperCase(), isActive: true },
    include: {
      client: {
        select: { clientCode: true, name: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function deactivateRoleInDb(roleId: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.info(`Mock Database: Deactivating role ${roleId} in memory`);
    const role = mockRolesMemoryStore.find(r => r.id === roleId);
    if (role) {
      role.isActive = false;
    }
    return role || null;
  }

  logger.info(`Database: Deactivating role ${roleId} in PostgreSQL`);
  return prisma.role.update({
    where: { id: roleId },
    data: { isActive: false },
  });
}
