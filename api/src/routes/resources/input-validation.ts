export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputValidationError';
  }
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// PostgreSQL text columns cannot store NUL.
export function rejectNulCharacters(input: Record<string, unknown>): void {
  if (Object.values(input).some((value) => typeof value === 'string' && value.includes('\0'))) {
    throw new InputValidationError('Text fields must not contain NUL characters.');
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}
