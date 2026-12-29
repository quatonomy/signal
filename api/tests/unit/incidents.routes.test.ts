import assert from 'node:assert/strict';
import express from 'express';
import { after, before, test } from 'node:test';
import {
  buildIncidentRouter,
  type IncidentRecord,
  type IncidentRepository,
} from '../../src/routes/incidents/incident.route.js';

const incidentId = 'c2e45df7-a563-48f6-91a6-ebac75a67604';
const serviceId = 'c3e45df7-a563-48f6-91a6-ebac75a67604';
const engineerId = 'c4e45df7-a563-48f6-91a6-ebac75a67604';
const missingId = 'c5e45df7-a563-48f6-91a6-ebac75a67604';
const initialIncident: IncidentRecord = {
  id: incidentId,
  title: 'Payments down',
  serviceId,
  engineerId: null,
  severity: 'high',
  status: 'open',
  description: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};
let incident: IncidentRecord = { ...initialIncident };
let writes = 0;
const repository: IncidentRepository = {
  async create(input) {
    writes += 1;
    incident = { ...initialIncident, ...input };
    return incident;
  },
  async findById(id) {
    return id === incidentId ? incident : null;
  },
  async update(id, input) {
    writes += 1;
    incident = { ...incident, ...input };
    assert.equal(id, incidentId);
    return incident;
  },
  async service(id) {
    return id === serviceId;
  },
  async engineer(id) {
    return id === engineerId;
  },
};

const app = express();
app.use(express.json());
app.use(buildIncidentRouter(repository));
let apiUrl: string;
const server = app.listen(0, '127.0.0.1');

before(async () => {
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('API server did not bind to a TCP address.');
  }
  apiUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

async function send(path: string, method: string, body: unknown) {
  return fetch(`${apiUrl}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('create validates and passes a normalized incident to the repository', async () => {
  const response = await send('/incidents', 'POST', {
    title: ' Payments down ',
    serviceId,
    engineerId,
    severity: 'high',
    status: 'open',
  });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).title, 'Payments down');
  assert.equal(incident.engineerId, engineerId);
});

test('GET returns the incident without requiring a request body', async () => {
  const response = await fetch(`${apiUrl}/incidents/${incidentId}`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).id, incidentId);
});

test('invalid input and unknown references do not write an incident', async () => {
  const beforeWrites = writes;
  const input = { title: 'Payments down', serviceId, severity: 'high', status: 'open' };
  const invalid = await send('/incidents', 'POST', { ...input, severity: 'urgent' });
  assert.equal(invalid.status, 400);
  const missingService = await send('/incidents', 'POST', { ...input, serviceId: missingId });
  assert.equal(missingService.status, 404);
  const missingEngineer = await send('/incidents', 'POST', { ...input, engineerId: missingId });
  assert.equal(missingEngineer.status, 404);
  assert.equal(writes, beforeWrites);
});

test('PATCH validates a partial update and targets the requested incident', async () => {
  const response = await send(`/incidents/${incidentId}`, 'PATCH', {
    engineerId,
    status: 'investigating',
  });
  assert.equal(response.status, 200);
  const updated = await response.json();
  assert.equal(updated.engineerId, engineerId);
  assert.equal(updated.status, 'investigating');
  assert.equal(updated.title, 'Payments down');
});

test('PATCH rejects invalid input, unknown references and unknown incidents without writing', async () => {
  const beforeWrites = writes;
  assert.equal((await send(`/incidents/${incidentId}`, 'PATCH', {})).status, 400);
  assert.equal((await send(`/incidents/${incidentId}`, 'PATCH', { engineerId: missingId })).status, 404);
  assert.equal((await send(`/incidents/${missingId}`, 'PATCH', { status: 'resolved' })).status, 404);
  assert.equal((await send('/incidents/bad-id', 'PATCH', { status: 'resolved' })).status, 400);
  assert.equal(writes, beforeWrites);
});
