import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as validation from '../../src/routes/incidents/incident.validation.js';
import { InputValidationError } from '../../src/routes/resources/input-validation.js';

const serviceId = 'c3e45df7-a563-48f6-91a6-ebac75a67604';
const engineerId = 'c4e45df7-a563-48f6-91a6-ebac75a67604';
const validIncident = {
  title: ' Payments down ',
  serviceId,
  severity: 'high',
  status: 'open',
};

describe('incident input validation', () => {
  it('parses creation input and normalizes optional fields', () => {
    assert.deepEqual(
      validation.parseIncidentInput({
        ...validIncident,
        description: ' Payment errors ',
        engineerId,
      }),
      { ...validIncident, title: 'Payments down', description: 'Payment errors', engineerId },
    );
    assert.deepEqual(
      validation.parseIncidentInput({
        ...validIncident,
        title: 'Payments down',
        description: null,
        engineerId: null,
      }),
      { ...validIncident, title: 'Payments down', description: null, engineerId: null },
    );
  });

  it('rejects invalid creation input', () => {
    for (const input of [
      null,
      [],
      {},
      { ...validIncident, title: '  ' },
      { ...validIncident, serviceId: 'not-a-uuid' },
      { ...validIncident, engineerId: 42 },
      { ...validIncident, severity: 'urgent' },
      { ...validIncident, status: 'closed' },
      { ...validIncident, description: 3 },
      { ...validIncident, unknown: true },
    ]) {
      assert.throws(() => validation.parseIncidentInput(input), InputValidationError);
    }
  });

  it('parses partial updates, including clearing optional fields', () => {
    assert.deepEqual(validation.parseIncidentUpdateInput({ title: ' Updated ' }), {
      title: 'Updated',
    });
    assert.deepEqual(
      validation.parseIncidentUpdateInput({ engineerId: null, description: null }),
      { engineerId: null, description: null },
    );
    assert.deepEqual(validation.parseIncidentUpdateInput({ serviceId, severity: 'critical' }), {
      serviceId,
      severity: 'critical',
    });
  });

  it('rejects empty or invalid updates', () => {
    for (const input of [
      null,
      {},
      { title: '' },
      { serviceId: null },
      { engineerId: 'bad-id' },
      { severity: 'urgent' },
      { status: null },
      { description: false },
      { unknown: true },
    ]) {
      assert.throws(() => validation.parseIncidentUpdateInput(input), InputValidationError);
    }
  });
});
