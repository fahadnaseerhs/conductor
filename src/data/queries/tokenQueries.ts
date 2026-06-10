import prisma from '../db';
import { logger } from '../../utils/logger';

export interface CreateBookingTokenInput {
  token: string;
  candidateId: string;
  clientCode: string;
  expiresAt: Date;
}

export const mockBookingTokensMemoryStore: any[] = [];

export async function createBookingTokenInDb(data: CreateBookingTokenInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const record = {
      id: Math.random().toString(36).substring(2, 11),
      token: data.token,
      candidateId: data.candidateId,
      clientCode: data.clientCode.toUpperCase(),
      expiresAt: data.expiresAt,
      used: false,
      createdAt: new Date(),
    };
    mockBookingTokensMemoryStore.push(record);
    return record;
  }

  return prisma.bookingToken.create({
    data: {
      token: data.token,
      candidateId: data.candidateId,
      clientCode: data.clientCode.toUpperCase(),
      expiresAt: data.expiresAt,
    },
  });
}

export async function getBookingTokenFromDb(token: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return mockBookingTokensMemoryStore.find(t => t.token === token) || null;
  }

  return prisma.bookingToken.findUnique({
    where: { token },
    include: {
      candidate: {
        include: {
          role: { select: { id: true, title: true } },
          client: { select: { clientCode: true, name: true, gmail: true } },
        },
      },
    },
  });
}

export async function markBookingTokenUsedInDb(token: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const record = mockBookingTokensMemoryStore.find(t => t.token === token);
    if (!record) return null;
    record.used = true;
    return record;
  }

  return prisma.bookingToken.update({
    where: { token },
    data: { used: true },
  });
}
