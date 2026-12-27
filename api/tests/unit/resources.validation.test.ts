import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InputValidationError } from '../../src/routes/resources/input-validation.js';
import { parseEngineerInput } from '../../src/routes/engineers/engineer.validation.js';
import { parseServiceInput } from '../../src/routes/services/service.validation.js';

describe('parseServiceInput', () => {
  it('trims valid service fields and preserves an optional description', () => {
    assert.deepEqual(
      parseServiceInput({ name: ' Payments ', description: ' Billing API ' }),
      { name: 'Payments', description: 'Billing API' },
    );
  });

  it('rejects missing names and non-string descriptions', () => {
    assert.throws(
      () => parseServiceInput({ name: '  ' }),
      InputValidationError,
    );
    assert.throws(
      () => parseServiceInput({ name: 'Payments', description: 42 }),
      InputValidationError,
    );
    assert.throws(() => parseServiceInput(null), InputValidationError);
  });
});

describe('parseEngineerInput', () => {
  it('trims names and normalizes email addresses', () => {
    assert.deepEqual(
      parseEngineerInput({ name: ' Ada Lovelace ', email: ' ADA@Example.com ' }),
      { name: 'Ada Lovelace', email: 'ada@example.com' },
    );
  });

  it('rejects missing names and invalid email addresses', () => {
    assert.throws(
      () => parseEngineerInput({ name: '', email: 'ada@example.com' }),
      InputValidationError,
    );
    assert.throws(
      () => parseEngineerInput({ name: 'Ada', email: 'not-an-email' }),
      InputValidationError,
    );
    assert.throws(() => parseEngineerInput([]), InputValidationError);
  });
});
