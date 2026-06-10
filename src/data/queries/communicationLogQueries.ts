import prisma from '../db';

export interface CreateCommunicationLogInput {
  type: string;
  recipient: string;
  subject: string;
  body: string;
  status?: string;
  clientCode?: string;
  candidateId?: string;
}

export const mockCommunicationLogsMemoryStore: any[] = [];

export async function createCommunicationLogInDb(data: CreateCommunicationLogInput) {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    const record = {
      id: Math.random().toString(36).substring(2, 11),
      type: data.type,
      recipient: data.recipient,
      subject: data.subject,
      body: data.body,
      status: data.status || 'SENT',
      clientCode: data.clientCode || null,
      candidateId: data.candidateId || null,
      createdAt: new Date(),
    };
    mockCommunicationLogsMemoryStore.push(record);
    return record;
  }

  return prisma.communicationLog.create({ data: { ...data, status: data.status || 'SENT' } });
}

export async function getCommunicationLogsFromDb() {
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  if (isMockMode) {
    return [...mockCommunicationLogsMemoryStore].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  return prisma.communicationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
}
