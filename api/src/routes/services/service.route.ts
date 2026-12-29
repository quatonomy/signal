import { Router } from 'express';
import type { RequestHandler } from 'express';
import { prisma } from '../../db/prisma.js';
import { isUuid } from '../resources/input-validation.js';
import { respondToResourceError } from '../resources/resource-errors.js';
import type { ServiceCreateInput } from './service.validation.js';
import { parseServiceInput } from './service.validation.js';

export type ServiceRecord = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ServiceRepository = {
  create(input: ServiceCreateInput): Promise<ServiceRecord>;
  findById(id: string): Promise<ServiceRecord | null>;
  findMany(): Promise<ServiceRecord[]>;
};

const prismaServiceRepository: ServiceRepository = {
  create: (input) => prisma.service.create({ data: input }),
  findById: (id) => prisma.service.findUnique({ where: { id } }),
  findMany: () => prisma.service.findMany(),
};

export function buildServiceRouter(
  repository: ServiceRepository = prismaServiceRepository,
): Router {
  const serviceRouter = Router();

  const createService: RequestHandler = async (request, response, next) => {
    try {
      const service = await repository.create(parseServiceInput(request.body));
      response.status(201).json(service);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const getServices: RequestHandler = async (request, response, next) => {
    try {
      const services = await repository.findMany();
      response.status(200).json(services);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const getServiceById: RequestHandler<{ id: string }> = async (request, response, next) => {
    if (!isUuid(request.params.id)) {
      response.status(400).json({ error: 'id must be a valid UUID.' });
      return;
    }

    try {
      const service = await repository.findById(request.params.id);

      if (!service) {
        response.status(404).json({ error: 'Service not found.' });
        return;
      }

      response.status(200).json(service);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  serviceRouter.post('/services', createService);
  serviceRouter.get('/services/:id', getServiceById);
  serviceRouter.get('/services', getServices);

  return serviceRouter;
}
