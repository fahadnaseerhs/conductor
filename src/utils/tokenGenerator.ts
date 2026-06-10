import crypto from 'crypto';

/** Cryptographically secure URL-safe token */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}
