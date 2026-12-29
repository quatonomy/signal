import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import { handleUnexpectedError } from '../../src/middleware/json-error-handler.js';

test('unexpected errors are logged but not described to the caller', async (context) => {
  const failure = new Error('secret internal detail');
  const log = context.mock.method(console, 'error', () => {});
  const app = express();
  app.get('/fail', () => {
    throw failure;
  });
  app.use(handleUnexpectedError);

  const server = app.listen(0, '127.0.0.1');
  context.after(() => server.close());
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');

  const response = await fetch(`http://127.0.0.1:${address.port}/fail`);

  assert.equal(response.status, 500);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  assert.deepEqual(await response.json(), { error: 'Internal server error.' });
  assert.deepEqual(log.mock.calls[0]?.arguments, [failure]);
});
