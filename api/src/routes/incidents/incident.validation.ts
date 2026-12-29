import { InputValidationError, isObject, isUuid, rejectNulCharacters } from '../resources/input-validation.js';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'investigating' | 'resolved';

export type IncidentCreateInput = {
  title: string;
  serviceId: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  description?: string | null;
  engineerId?: string | null;
};

export type IncidentUpdateInput = Partial<IncidentCreateInput>;

const incidentFields = ['title', 'serviceId', 'severity', 'status', 'description', 'engineerId'];

export function parseIncidentUpdateInput(input: unknown): IncidentUpdateInput {
  if (!isObject(input)) {
    throw new InputValidationError('Request body must be a JSON object.');
  }
  rejectNulCharacters(input);

  const fields = Object.keys(input);
  if (fields.length === 0) {
    throw new InputValidationError('Request body must contain at least one incident field.');
  }
  if (fields.some((field) => !incidentFields.includes(field))) {
    throw new InputValidationError('Request body contains an unknown incident field.');
  }

  const result: IncidentUpdateInput = {};

  if ('title' in input) {
    if (typeof input.title !== 'string' || input.title.trim() === '') {
      throw new InputValidationError('title must be a non-empty string.');
    }
    result.title = input.title.trim();
  }
  if ('description' in input) {
    if (input.description !== null && typeof input.description !== 'string') {
      throw new InputValidationError('description must be a string or null.');
    }
    result.description = typeof input.description === 'string'
      ? input.description.trim()
      : null;
  }
  if ('serviceId' in input) {
    if (typeof input.serviceId !== 'string' || !isUuid(input.serviceId)) {
      throw new InputValidationError('serviceId must be a valid UUID.');
    }
    result.serviceId = input.serviceId;
  }
  if ('engineerId' in input) {
    if (
      input.engineerId !== null &&
      (typeof input.engineerId !== 'string' || !isUuid(input.engineerId))
    ) {
      throw new InputValidationError('engineerId must be a valid UUID or null.');
    }
    result.engineerId = input.engineerId;
  }
  if ('severity' in input) {
    if (
      input.severity !== 'low' &&
      input.severity !== 'medium' &&
      input.severity !== 'high' &&
      input.severity !== 'critical'
    ) {
      throw new InputValidationError('severity must be low, medium, high, or critical.');
    }
    result.severity = input.severity;
  }
  if ('status' in input) {
    if (
      input.status !== 'open' &&
      input.status !== 'investigating' &&
      input.status !== 'resolved'
    ) {
      throw new InputValidationError('status must be open, investigating, or resolved.');
    }
    result.status = input.status;
  }

  return result;
}

export function parseIncidentInput(input: unknown): IncidentCreateInput {
  const parsed = parseIncidentUpdateInput(input);
  if (
    parsed.title === undefined ||
    parsed.serviceId === undefined ||
    parsed.severity === undefined ||
    parsed.status === undefined
  ) {
    throw new InputValidationError('title, serviceId, severity, and status are required.');
  }

  return {
    ...parsed,
    title: parsed.title,
    serviceId: parsed.serviceId,
    severity: parsed.severity,
    status: parsed.status,
  };
}