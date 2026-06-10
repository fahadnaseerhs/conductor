import { getBookingTokenFromDb } from '../../data/queries/tokenQueries';
import { getCandidateByIdFromDb } from '../../data/queries/candidateQueries';

export type TokenValidationError = 'NOT_FOUND' | 'EXPIRED' | 'USED';

export interface ValidatedBookingToken {
  token: string;
  candidateId: string;
  clientCode: string;
  candidate: any;
}

export async function validateBookingToken(token: string): Promise<ValidatedBookingToken> {
  if (!token || token.length < 16) {
    throw Object.assign(new Error('Invalid booking token.'), { code: 'NOT_FOUND' as TokenValidationError });
  }

  const record = await getBookingTokenFromDb(token);
  if (!record) {
    throw Object.assign(new Error('Invalid booking token.'), { code: 'NOT_FOUND' as TokenValidationError });
  }

  if (record.used) {
    throw Object.assign(new Error('This booking link has already been used.'), { code: 'USED' as TokenValidationError });
  }

  if (new Date(record.expiresAt) < new Date()) {
    throw Object.assign(new Error('This booking link has expired.'), { code: 'EXPIRED' as TokenValidationError });
  }

  const candidate = record.candidate || await getCandidateByIdFromDb(record.candidateId);
  if (!candidate) {
    throw Object.assign(new Error('Invalid booking token.'), { code: 'NOT_FOUND' as TokenValidationError });
  }

  if (candidate.clientCode !== record.clientCode) {
    throw Object.assign(new Error('Token does not match candidate client.'), { code: 'NOT_FOUND' as TokenValidationError });
  }

  return {
    token: record.token,
    candidateId: record.candidateId,
    clientCode: record.clientCode,
    candidate,
  };
}
