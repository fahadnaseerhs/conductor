import { PipelineStage } from '../../utils/stageConstants';

export interface MockNotionCandidate {
  notionPageId: string;
  notionDbId: string;
  roleId: string;
  name: string;
  email: string;
  stage: PipelineStage | string;
  updatedAt: Date;
}

export const mockNotionCandidatesStore: MockNotionCandidate[] = [];

export function upsertMockNotionCandidate(entry: Omit<MockNotionCandidate, 'updatedAt'>): MockNotionCandidate {
  const normalizedEmail = entry.email.trim().toLowerCase();
  const existingIndex = mockNotionCandidatesStore.findIndex(
    c => c.notionDbId === entry.notionDbId && c.email === normalizedEmail
  );

  const record: MockNotionCandidate = {
    ...entry,
    email: normalizedEmail,
    updatedAt: new Date(),
  };

  if (existingIndex >= 0) {
    mockNotionCandidatesStore[existingIndex] = record;
    return record;
  }

  mockNotionCandidatesStore.push(record);
  return record;
}

export function getMockNotionCandidatesByDbId(notionDbId: string): MockNotionCandidate[] {
  return mockNotionCandidatesStore.filter(c => c.notionDbId === notionDbId);
}

export function updateMockNotionCandidateStage(notionPageId: string, stage: string): MockNotionCandidate | null {
  const candidate = mockNotionCandidatesStore.find(c => c.notionPageId === notionPageId);
  if (!candidate) return null;
  candidate.stage = stage;
  candidate.updatedAt = new Date();
  return candidate;
}
