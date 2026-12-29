import { InputValidationError, isObject, rejectNulCharacters } from '../resources/input-validation.js';

export type EngineerCreateInput = {
  name: string;
  email: string;
};

export function parseEngineerInput(input: unknown): EngineerCreateInput {
  if (!isObject(input)) {
    throw new InputValidationError('Request body must be a JSON object.');
  }
  rejectNulCharacters(input);

  if (typeof input.name !== 'string' || input.name.trim() === '') {
    throw new InputValidationError('name must be a non-empty string.');
  }

  if (
    typeof input.email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
  ) {
    throw new InputValidationError('email must be a valid email address.');
  }

  return {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
  };
}
