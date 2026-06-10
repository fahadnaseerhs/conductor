export interface MockEmailMessage {
  id: string;
  type: string;
  recipient: string;
  subject: string;
  body: string;
  htmlBody?: string;
  actionLinks?: { label: string; url: string }[];
  createdAt: Date;
}

export const mockEmailOutbox: MockEmailMessage[] = [];

export function pushMockEmail(message: Omit<MockEmailMessage, 'id' | 'createdAt'>) {
  const email: MockEmailMessage = {
    id: Math.random().toString(36).substring(2, 11),
    createdAt: new Date(),
    ...message,
  };
  mockEmailOutbox.unshift(email);
  return email;
}

export function getMockEmailOutbox(): MockEmailMessage[] {
  return [...mockEmailOutbox];
}
