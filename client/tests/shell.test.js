import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('serves the Signal client shell', async () => {
  const server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 0 },
    logLevel: 'silent',
  });

  try {
    await server.listen();
    const address = server.httpServer.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /<title>Signal<\/title>/);
  } finally {
    await server.close();
  }
});
