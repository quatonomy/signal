import { Prisma } from '@prisma/client';
import type { NextFunction, Response } from 'express';
import { InputValidationError } from './input-validation.js';

export function respondToResourceError(
  error: unknown,
  response: Response,
  next: NextFunction,
): void {
  if (error instanceof InputValidationError) {
    response.status(400).json({ error: error.message });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    response.status(409).json({ error: 'A record with this unique value already exists.' });
    return;
  }

  next(error);
}
