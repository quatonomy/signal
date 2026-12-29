import { InputValidationError, isObject, rejectNulCharacters } from '../resources/input-validation.js';

export type ServiceCreateInput = {
  name: string;
  description?: string;
};

export function parseServiceInput(input: unknown): ServiceCreateInput {
  if (!isObject(input)) {
    throw new InputValidationError('Request body must be a JSON object.');
  }
  rejectNulCharacters(input);

  if (typeof input.name !== 'string' || input.name.trim() === '') {
    throw new InputValidationError('name must be a non-empty string.');
  }

  if (input.description !== undefined && typeof input.description !== 'string') {
    throw new InputValidationError('description must be a string.');
  }

  return {
    name: input.name.trim(),
    ...(typeof input.description === 'string'
      ? { description: input.description.trim() }
      : {}),
  };
}
