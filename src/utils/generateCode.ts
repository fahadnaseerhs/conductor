/**
 * Generates a unique client code format CLI-001, CLI-002, etc.
 * @param nextNumber The numerical sequence number (e.g. 1, 2, 10)
 */
export function generateClientCode(nextNumber: number): string {
  return `CLI-${String(nextNumber).padStart(3, '0')}`;
}
