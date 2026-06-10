import prisma from '../db';
import { logger } from '../../utils/logger';

export interface CreateClientInput {
  clientCode: string;
  name: string;
  gmail: string;
}

// In-memory database mock fallback store
export const mockClientsMemoryStore: any[] = [];

// Seed memory store with a default client to make local runs immediately interactive
mockClientsMemoryStore.push({
  id: 'f00a4d4d-8547-4f70-b897-82a2e7e8200c',
  clientCode: 'CLI-001',
  name: 'SynAck',
  gmail: 'synack.interviews@gmail.com',
  googleAccessToken: 'mock_access_token',
  googleRefreshToken: 'mock_refresh_token',
  googleTokenExpiry: new Date(Date.now() + 3600000),
  status: 'ACTIVE',
  createdAt: new Date(),
  updatedAt: new Date(),
  availabilityWindows: [
    { dayOfWeek: 2, startTime: '10:00', endTime: '15:00' }, // Tuesday
    { dayOfWeek: 4, startTime: '10:00', endTime: '15:00' }  // Thursday
  ],
  roles: []
});

export async function createClientInDb(data: CreateClientInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    // Check if clientCode already exists (simulate DB unique constraint)
    const existsCode = mockClientsMemoryStore.some(c => c.clientCode === data.clientCode);
    if (existsCode) {
      const err: any = new Error('Unique constraint failed on clientCode');
      err.code = 'P2002';
      err.meta = { target: ['clientCode'] };
      throw err;
    }

    // Check if gmail already exists (simulate DB unique constraint)
    const existsGmail = mockClientsMemoryStore.some(c => c.gmail === data.gmail.toLowerCase());
    if (existsGmail) {
      const err: any = new Error('Unique constraint failed on gmail');
      err.code = 'P2002';
      err.meta = { target: ['gmail'] };
      throw err;
    }

    logger.info(`Mock Database: Creating client ${data.name} (${data.clientCode}) in memory`);
    const newClient = {
      id: Math.random().toString(36).substring(2, 11),
      clientCode: data.clientCode,
      name: data.name,
      gmail: data.gmail,
      googleAccessToken: null,
      googleRefreshToken: null,
      googleTokenExpiry: null,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
      availabilityWindows: [],
      roles: [],
    };
    mockClientsMemoryStore.push(newClient);
    return newClient;
  }

  logger.info(`Database: Creating client ${data.name} (${data.clientCode}) in PostgreSQL`);
  return prisma.client.create({
    data: {
      clientCode: data.clientCode,
      name: data.name,
      gmail: data.gmail,
      status: 'ACTIVE',
    },
  });
}

export async function getClientListFromDb() {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug('Mock Database: Fetching all clients from memory');
    return mockClientsMemoryStore.map(client => ({
      ...client,
      _count: { roles: client.roles ? client.roles.length : 0 }
    }));
  }

  logger.debug('Database: Fetching all clients from PostgreSQL');
  return prisma.client.findMany({
    include: {
      _count: {
        select: { roles: true },
      },
    },
    orderBy: {
      clientCode: 'asc',
    },
  });
}

export async function getClientByCodeFromDb(clientCode: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug(`Mock Database: Fetching client by code: ${clientCode} from memory`);
    const client = mockClientsMemoryStore.find(c => c.clientCode === clientCode.toUpperCase());
    return client || null;
  }

  logger.debug(`Database: Fetching client by code: ${clientCode} from PostgreSQL`);
  return prisma.client.findUnique({
    where: { clientCode: clientCode.toUpperCase() },
    include: {
      availabilityWindows: true,
      roles: true,
    },
  });
}

export async function getClientByGmailFromDb(gmail: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug(`Mock Database: Fetching client by gmail: ${gmail} from memory`);
    const client = mockClientsMemoryStore.find(c => c.gmail === gmail.toLowerCase());
    return client || null;
  }

  logger.debug(`Database: Fetching client by gmail: ${gmail} from PostgreSQL`);
  return prisma.client.findUnique({
    where: { gmail: gmail.toLowerCase() }
  });
}

export async function getHighestClientCodeFromDb(): Promise<string | null> {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.debug('Mock Database: Getting highest client code from memory');
    if (mockClientsMemoryStore.length === 0) return null;
    const sorted = [...mockClientsMemoryStore].sort((a, b) => b.clientCode.localeCompare(a.clientCode));
    return sorted[0].clientCode;
  }

  logger.debug('Database: Getting highest client code from PostgreSQL');
  const lastClient = await prisma.client.findFirst({
    orderBy: {
      clientCode: 'desc'
    }
  });
  return lastClient ? lastClient.clientCode : null;
}

export async function getClientCountFromDb(): Promise<number> {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return mockClientsMemoryStore.length;
  }
  return prisma.client.count();
}

export async function updateClientGoogleTokensInDb(
  clientCode: string,
  tokens: { accessToken: string; refreshToken?: string; expiryDate?: Date }
) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    logger.info(`Mock Database: Updating Google tokens for client ${clientCode} in memory`);
    const client = mockClientsMemoryStore.find(c => c.clientCode === clientCode.toUpperCase());
    if (client) {
      client.googleAccessToken = tokens.accessToken;
      if (tokens.refreshToken) client.googleRefreshToken = tokens.refreshToken;
      client.googleTokenExpiry = tokens.expiryDate;
    }
    return client;
  }

  logger.info(`Database: Updating Google tokens for client ${clientCode} in PostgreSQL`);
  return prisma.client.update({
    where: { clientCode: clientCode.toUpperCase() },
    data: {
      googleAccessToken: tokens.accessToken,
      ...(tokens.refreshToken ? { googleRefreshToken: tokens.refreshToken } : {}),
      googleTokenExpiry: tokens.expiryDate,
    },
  });
}
