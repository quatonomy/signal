import { Router } from 'express';
import type { RequestHandler } from 'express';
import { prisma } from '../../db/prisma.js';
import { isUuid } from '../resources/input-validation.js';
import { respondToResourceError } from '../resources/resource-errors.js';
import type {
  IncidentCreateInput,
  IncidentSeverity,
  IncidentStatus,
  IncidentUpdateInput,
} from './incident.validation.js';
import { parseIncidentInput, parseIncidentUpdateInput } from './incident.validation.js';

export type IncidentRecord = {
  id: string;
  title: string;
  description: string | null;
  serviceId: string;
  engineerId: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type IncidentRepository = {
  create(input: IncidentCreateInput): Promise<IncidentRecord>;
  findById(id: string): Promise<IncidentRecord | null>;
  update(id: string, input: IncidentUpdateInput): Promise<IncidentRecord | null>;
  service(id: string): Promise<boolean>;
  engineer(id: string): Promise<boolean>;
};

const prismaIncidentRepository: IncidentRepository = {
  create: (input) => prisma.incident.create({ data: input }),
  findById: (id) => prisma.incident.findUnique({ where: { id } }),
  update: (id, input) => prisma.incident.update({ where: { id }, data: input }),
  service: async (id) => (await prisma.service.count({ where: { id } })) > 0,
  engineer: async (id) => (await prisma.engineer.count({ where: { id } })) > 0,
};

export function buildIncidentRouter(
  repository: IncidentRepository = prismaIncidentRepository,
): Router {
  const incidentRouter = Router();

  async function findMissingReference(input: IncidentUpdateInput): Promise<string | null> {
    if (input.serviceId !== undefined && !(await repository.service(input.serviceId))) {
      return 'Service not found.';
    }
    if (input.engineerId != null && !(await repository.engineer(input.engineerId))) {
      return 'Engineer not found.';
    }
    return null;
  }

  const createIncident: RequestHandler = async (request, response, next) => {
    try {
      const input = parseIncidentInput(request.body);
      const missingReference = await findMissingReference(input);
      if (missingReference) {
        response.status(404).json({ error: missingReference });
        return;
      }

      const incident = await repository.create(input);
      response.status(201).json(incident);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const getIncidentById: RequestHandler<{ id: string }> = async (request, response, next) => {
    if (!isUuid(request.params.id)) {
      response.status(400).json({ error: 'id must be a valid UUID.' });
      return;
    }

    try {
      const incident = await repository.findById(request.params.id);

      if (!incident) {
        response.status(404).json({ error: 'Incident not found.' });
        return;
      }

      response.status(200).json(incident);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const updateIncident: RequestHandler<{ id: string }> = async (request, response, next) => {
    if (!isUuid(request.params.id)) {
      response.status(400).json({ error: 'id must be a valid UUID.' });
      return;
    }

    try {
      const input = parseIncidentUpdateInput(request.body);
      const incident = await repository.findById(request.params.id);

      if (!incident) {
        response.status(404).json({ error: 'Incident not found.' });
        return;
      }

      const missingReference = await findMissingReference(input);
      if (missingReference) {
        response.status(404).json({ error: missingReference });
        return;
      }

      const updatedIncident = await repository.update(request.params.id, input);
      if (!updatedIncident) {
        response.status(404).json({ error: 'Incident not found.' });
        return;
      }
      response.status(200).json(updatedIncident);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  incidentRouter.post('/incidents', createIncident);
  incidentRouter.get('/incidents/:id', getIncidentById);
  incidentRouter.patch('/incidents/:id', updateIncident);

  return incidentRouter;
}
