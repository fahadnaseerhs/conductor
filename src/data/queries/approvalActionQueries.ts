import prisma from '../db';

export interface CreateApprovalActionInput {
  token: string;
  candidateId: string;
  expiresAt: Date;
}

export const mockApprovalActionsMemoryStore: any[] = [];

export async function createApprovalActionInDb(data: CreateApprovalActionInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const record = {
      id: Math.random().toString(36).substring(2, 11),
      token: data.token,
      candidateId: data.candidateId,
      expiresAt: data.expiresAt,
      resolved: false,
      resolution: null,
      createdAt: new Date(),
    };
    mockApprovalActionsMemoryStore.push(record);
    return record;
  }

  return prisma.approvalActionToken.create({ data });
}

export async function getApprovalActionByTokenFromDb(token: string) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return mockApprovalActionsMemoryStore.find(a => a.token === token) || null;
  }

  return prisma.approvalActionToken.findUnique({
    where: { token },
    include: {
      candidate: {
        include: {
          role: { select: { id: true, title: true } },
          client: { select: { clientCode: true, name: true } },
        },
      },
    },
  });
}

export async function resolveApprovalActionInDb(token: string, resolution: 'CONFIRM' | 'HOLD') {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const record = mockApprovalActionsMemoryStore.find(a => a.token === token);
    if (!record) return null;
    record.resolved = true;
    record.resolution = resolution;
    return record;
  }

  return prisma.approvalActionToken.update({
    where: { token },
    data: { resolved: true, resolution },
  });
}

export async function hasPendingApprovalForCandidate(candidateId: string): Promise<boolean> {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';
  const now = new Date();

  if (isMockMode) {
    return mockApprovalActionsMemoryStore.some(
      a => a.candidateId === candidateId && !a.resolved && a.expiresAt > now
    );
  }

  const count = await prisma.approvalActionToken.count({
    where: { candidateId, resolved: false, expiresAt: { gt: now } },
  });
  return count > 0;
}
