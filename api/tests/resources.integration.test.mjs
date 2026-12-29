import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const apiUrl = process.env.API_BASE_URL ?? 'http://127.0.0.1:3000';

async function createResource(path, input) {
  return fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
}

test('services can be created and looked up', async () => {
  const name = `Payments ${randomUUID()}`;
  const createResponse = await createResource('/services', {
    name,
    description: 'Payment processing',
  });

  assert.equal(createResponse.status, 201);
  const createdService = await createResponse.json();
  assert.match(createdService.id, /^[0-9a-f-]{36}$/i);
  assert.equal(createdService.name, name);
  assert.equal(createdService.description, 'Payment processing');

  const lookupResponse = await fetch(`${apiUrl}/services/${createdService.id}`);
  assert.equal(lookupResponse.status, 200);
  assert.deepEqual(await lookupResponse.json(), createdService);
});

test('invalid service input is rejected', async () => {
  const response = await createResource('/services', { name: '  ' });
  assert.equal(response.status, 400);
});

test('duplicate service names are rejected', async () => {
  const name = `Billing ${randomUUID()}`;
  const input = { name };
  const firstResponse = await createResource('/services', input);
  assert.equal(firstResponse.status, 201);

  const duplicateResponse = await createResource('/services', input);
  assert.equal(duplicateResponse.status, 409);
});

test('engineers can be created and looked up', async () => {
  const suffix = randomUUID();
  const input = { name: `Engineer ${suffix}`, email: `${suffix}@example.com` };
  const createResponse = await createResource('/engineers', input);

  assert.equal(createResponse.status, 201);
  const createdEngineer = await createResponse.json();
  assert.match(createdEngineer.id, /^[0-9a-f-]{36}$/i);
  assert.equal(createdEngineer.name, input.name);
  assert.equal(createdEngineer.email, input.email);

  const lookupResponse = await fetch(`${apiUrl}/engineers/${createdEngineer.id}`);
  assert.equal(lookupResponse.status, 200);
  assert.deepEqual(await lookupResponse.json(), createdEngineer);
});

test('invalid engineer input is rejected', async () => {
  const response = await createResource('/engineers', {
    name: 'Engineer',
    email: 'not-an-email',
  });
  assert.equal(response.status, 400);
});

test('duplicate engineer emails are rejected', async () => {
  const suffix = randomUUID();
  const input = { name: `Engineer ${suffix}`, email: `${suffix}@example.com` };
  const firstResponse = await createResource('/engineers', input);
  assert.equal(firstResponse.status, 201);

  const duplicateResponse = await createResource('/engineers', {
    name: `Other Engineer ${suffix}`,
    email: input.email.toUpperCase(),
  });
  assert.equal(duplicateResponse.status, 409);
});

test('services are listed with the fields needed to select one', async () => {
  const createResponse = await createResource('/services', { name: `Search ${randomUUID()}` });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();

  const listResponse = await fetch(`${apiUrl}/services`);
  assert.equal(listResponse.status, 200);
  const services = await listResponse.json();
  assert.deepEqual(services.find((service) => service.id === created.id), created);
});

test('engineers are listed with the fields needed to select one', async () => {
  const suffix = randomUUID();
  const createResponse = await createResource('/engineers', {
    name: `Engineer ${suffix}`,
    email: `${suffix}@example.com`,
  });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();

  const listResponse = await fetch(`${apiUrl}/engineers`);
  assert.equal(listResponse.status, 200);
  const engineers = await listResponse.json();
  assert.deepEqual(engineers.find((engineer) => engineer.id === created.id), created);
});

test('NUL characters are rejected as invalid input', async () => {
  const suffix = randomUUID();
  for (const [path, input] of [
    ['/services', { name: `Nul\u0000 ${suffix}` }],
    ['/services', { name: `Service ${suffix}`, description: 'Nul\u0000' }],
    ['/engineers', { name: 'Nul\u0000', email: `${suffix}@example.com` }],
    ['/engineers', { name: 'Engineer', email: `nul\u0000${suffix}@example.com` }],
  ]) {
    const response = await createResource(path, input);
    assert.equal(response.status, 400, JSON.stringify(input));
    assert.deepEqual(await response.json(), { error: 'Text fields must not contain NUL characters.' });
  }
});

test('oversized bodies are rejected without exposing internals', async () => {
  const response = await createResource('/services', { name: 'a'.repeat(200_000) });
  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { error: 'Request could not be processed.' });
});

test('malformed resource identifiers are rejected', async () => {
  const response = await fetch(`${apiUrl}/services/not-a-uuid`);
  assert.equal(response.status, 400);
});

test('valid but unknown resource identifiers return not found', async () => {
  const response = await fetch(`${apiUrl}/services/${randomUUID()}`);
  assert.equal(response.status, 404);
});
