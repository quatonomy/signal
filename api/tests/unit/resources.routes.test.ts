import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { after, before, test } from 'node:test';
import {
  createEngineerRouter,
  type EngineerRecord,
  type EngineerRepository,
} from '../../src/routes/engineers/engineer.route.js';
import {
  createServiceRouter,
  type ServiceRecord,
  type ServiceRepository,
} from '../../src/routes/services/service.route.js';

const serviceRecords = new Map<string, ServiceRecord>();
const engineerRecords = new Map<string, EngineerRecord>();
const serviceRepository: ServiceRepository = {
  async create(input) {
    const now = new Date();
    const service = {
      id: randomUUID(),
      name: input.name,
      description: input.description ?? null,
      createdAt: now,
      updatedAt: now,
    };
    serviceRecords.set(service.id, service);
    return service;
  },
  async findById(id) {
    return serviceRecords.get(id) ?? null;
  },
};
const engineerRepository: EngineerRepository = {
  async create(input) {
    const now = new Date();
    const engineer = {
      id: randomUUID(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    engineerRecords.set(engineer.id, engineer);
    return engineer;
  },
  async findById(id) {
    return engineerRecords.get(id) ?? null;
  },
};
const app = express();
app.use(express.json());
app.use(createServiceRouter(serviceRepository));
app.use(createEngineerRouter(engineerRepository));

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

test('service create and lookup routes return stored records', async () => {
  const createResponse = await fetch(`${apiUrl}/services`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: ' Payments ',
      description: ' Billing API ',
    }),
  });
  assert.equal(createResponse.status, 201);
  const service = await createResponse.json();
  assert.equal(service.name, 'Payments');
  assert.equal(service.description, 'Billing API');

  const lookupResponse = await fetch(`${apiUrl}/services/${service.id}`);
  assert.equal(lookupResponse.status, 200);
  assert.deepEqual(await lookupResponse.json(), service);
});

test('engineer create and lookup routes return stored records', async () => {
  const createResponse = await fetch(`${apiUrl}/engineers`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: ' Ada Lovelace ',
      email: ' ADA@EXAMPLE.COM ',
    }),
  });
  assert.equal(createResponse.status, 201);
  const engineer = await createResponse.json();
  assert.equal(engineer.name, 'Ada Lovelace');
  assert.equal(engineer.email, 'ada@example.com');

  const lookupResponse = await fetch(`${apiUrl}/engineers/${engineer.id}`);
  assert.equal(lookupResponse.status, 200);
  assert.deepEqual(await lookupResponse.json(), engineer);
});
