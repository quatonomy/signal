import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const apiUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000';

async function send(path, method, body) {
  return fetch(`${apiUrl}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function createReferences() {
  const suffix = randomUUID();
  const service = await send('/services', 'POST', { name: `Service ${suffix}` });
  const engineer = await send('/engineers', 'POST', {
    name: 'Ada Lovelace',
    email: `${suffix}@example.com`,
  });
  assert.equal(service.status, 201);
  assert.equal(engineer.status, 201);
  return { serviceId: (await service.json()).id, engineerId: (await engineer.json()).id };
}

async function getIncident(id) {
  const response = await fetch(`${apiUrl}/incidents/${id}`);
  assert.equal(response.status, 200);
  return response.json();
}

test('incidents are persisted, assigned and updated', async () => {
  const { serviceId, engineerId } = await createReferences();
  const input = { title: 'Payments down', serviceId, severity: 'high', status: 'open' };

  const createResponse = await send('/incidents', 'POST', input);
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  assert.equal(created.engineerId, null);
  assert.equal(created.description, null);
  assert.deepEqual(await getIncident(created.id), created);

  const updateResponse = await send(`/incidents/${created.id}`, 'PATCH', {
    engineerId,
    severity: 'critical',
    status: 'investigating',
  });
  assert.equal(updateResponse.status, 200);
  const updated = await getIncident(created.id);
  assert.equal(updated.engineerId, engineerId);
  assert.equal(updated.severity, 'critical');
  assert.equal(updated.status, 'investigating');
  assert.equal(updated.title, input.title);
});

test('invalid input is rejected without changing the incident', async () => {
  const { serviceId } = await createReferences();
  const createResponse = await send('/incidents', 'POST', {
    title: 'Payments down', serviceId, severity: 'low', status: 'open',
  });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();

  for (const change of [
    { engineerId: 'not-a-uuid' },
    { serviceId: 'not-a-uuid' },
    { severity: 'urgent' },
    { status: 'closed' },
    { description: 'Nul\u0000' },
  ]) {
    const response = await send(`/incidents/${created.id}`, 'PATCH', {
      title: 'Should not be saved',
      ...change,
    });
    assert.equal(response.status, 400, JSON.stringify(change));
  }
  assert.deepEqual(await getIncident(created.id), created);
});

test('malformed JSON is rejected with a JSON error', async () => {
  const response = await fetch(`${apiUrl}/incidents`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad',
  });
  assert.equal(response.status, 400);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), { error: 'Request body must be valid JSON.' });
});

test('unknown references are rejected without changing the incident', async () => {
  const { serviceId } = await createReferences();
  const input = { title: 'Payments down', serviceId, severity: 'low', status: 'open' };

  const unknownService = await send('/incidents', 'POST', { ...input, serviceId: randomUUID() });
  assert.equal(unknownService.status, 404);

  const createResponse = await send('/incidents', 'POST', input);
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  const unknownEngineer = await send(`/incidents/${created.id}`, 'PATCH', {
    engineerId: randomUUID(),
    status: 'resolved',
  });
  assert.equal(unknownEngineer.status, 404);
  assert.deepEqual(await getIncident(created.id), created);
});
