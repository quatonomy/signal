import type { ErrorRequestHandler } from 'express';
import { isObject } from '../routes/resources/input-validation.js';

export const handleMalformedJson: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (isObject(error) && error.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'Request body must be valid JSON.' });
    return;
  }
  next(error);
};

export const handleUnexpectedError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const status = isObject(error) ? error.status : undefined;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    response.status(status).json({ error: 'Request could not be processed.' });
    return;
  }

  console.error(error);
  response.status(500).json({ error: 'Internal server error.' });
};
