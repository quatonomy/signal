import { Router } from 'express';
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
};

export function createServiceRouter(repository: ServiceRepository): Router {
  const serviceRouter = Router();

  serviceRouter.post('/services', async (request, response, next) => {
    try {
      const service = await repository.create(parseServiceInput(request.body));
      response.status(201).json(service);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  });

  serviceRouter.get('/services/:id', async (request, response, next) => {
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
  });

  return serviceRouter;
}
