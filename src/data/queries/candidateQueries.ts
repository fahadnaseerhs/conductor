import prisma from '../db';
import { logger } from '../../utils/logger';
import { mockRolesMemoryStore } from './roleQueries';

export interface UpsertCandidateInput {
  notionPageId: string;
  name: string;
  email: string;
  stage: string;
  roleId: string;
  clientCode: string;
}

export const mockCandidatesMemoryStore: any[] = [];

export async function upsertCandidateFromNotionInDb(data: UpsertCandidateInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';
  const email = data.email.trim().toLowerCase();

  if (isMockMode) {
    const role = mockRolesMemoryStore.find(r => r.id === data.roleId);
    const existing = mockCandidatesMemoryStore.find(c => c.notionPageId === data.notionPageId);
    const previousStage = existing?.stage;

    if (existing) {
      existing.name = data.name;
      existing.email = email;
      existing.stage = data.stage;
      existing.updatedAt = new Date();
      return { candidate: existing, previousStage, isNew: false };
    }

    const newCandidate = {
      id: Math.random().toString(36).substring(2, 11),
      notionPageId: data.notionPageId,
      name: data.name,
      email,
      stage: data.stage,
      roleId: data.roleId,
      clientCode: data.clientCode.toUpperCase(),
      createdAt: new Date(),
      updatedAt: new Date(),
      role: role ? { id: role.id, title: role.title, notionDbId: role.notionDbId } : null,
      client: role?.client || null,
    };
    mockCandidatesMemoryStore.push(newCandidate);
    return { candidate: newCandidate, previousStage: undefined, isNew: true };
  }

  const existing = await prisma.candidate.findUnique({ where: { notionPageId: data.notionPageId } });
  const previousStage = existing?.stage;

  const candidate = await prisma.candidate.upsert({
    where: { notionPageId: data.notionPageId },
    create: {
      notionPageId: data.notionPageId,
      name: data.name,
      email,
      stage: data.stage,
      roleId: data.roleId,
      clientCode: data.clientCode.toUpperCase(),
    },
    update: {
      name: data.name,
      email,
      stage: data.stage,
    },
    include: {
      role: { select: { id: true, title: true, notionDbId: true } },
      client: { select: { clientCode: true, name: true, gmail: true } },
    },
  });

  return { candidate, previousStage, isNew: !existing };
}

export async function updateCandidateStageInDb(candidateId: string, stage: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const candidate = mockCandidatesMemoryStore.find(c => c.id === candidateId);
    if (!candidate) return null;
    candidate.stage = stage;
    candidate.updatedAt = new Date();
    return candidate;
  }

  return prisma.candidate.update({
    where: { id: candidateId },
    data: { stage },
    include: {
      role: { select: { id: true, title: true, notionDbId: true } },
      client: { select: { clientCode: true, name: true, gmail: true } },
    },
  });
}

export async function getCandidateByIdFromDb(candidateId: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return mockCandidatesMemoryStore.find(c => c.id === candidateId) || null;
  }

  return prisma.candidate.findUnique({
    where: { id: candidateId },
    include: {
      role: { select: { id: true, title: true, notionDbId: true } },
      client: { select: { clientCode: true, name: true, gmail: true } },
    },
  });
}

export async function getAllCandidatesFromDb() {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return mockCandidatesMemoryStore.map(c => ({
      ...c,
      role: mockRolesMemoryStore.find(r => r.id === c.roleId) || c.role,
    }));
  }

  return prisma.candidate.findMany({
    include: {
      role: { select: { id: true, title: true, notionDbId: true } },
      client: { select: { clientCode: true, name: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function expireOldBookingTokensInDb(now: Date) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const { mockBookingTokensMemoryStore } = await import('./tokenQueries');
    let count = 0;
    for (const token of mockBookingTokensMemoryStore) {
      if (!token.used && token.expiresAt < now) {
        token.used = true;
        count++;
      }
    }
    logger.info(`Mock: Marked ${count} expired booking tokens as used`);
    return count;
  }

  const result = await prisma.bookingToken.updateMany({
    where: { used: false, expiresAt: { lt: now } },
    data: { used: true },
  });
  return result.count;
}
