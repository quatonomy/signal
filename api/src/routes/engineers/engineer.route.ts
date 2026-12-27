import { Router } from 'express';
import { isUuid } from '../resources/input-validation.js';
import { respondToResourceError } from '../resources/resource-errors.js';
import type { EngineerCreateInput } from './engineer.validation.js';
import { parseEngineerInput } from './engineer.validation.js';

export type EngineerRecord = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

export type EngineerRepository = {
  create(input: EngineerCreateInput): Promise<EngineerRecord>;
  findById(id: string): Promise<EngineerRecord | null>;
};

export function createEngineerRouter(repository: EngineerRepository): Router {
  const engineerRouter = Router();

  engineerRouter.post('/engineers', async (request, response, next) => {
    try {
      const engineer = await repository.create(parseEngineerInput(request.body));
      response.status(201).json(engineer);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  });

  engineerRouter.get('/engineers/:id', async (request, response, next) => {
    if (!isUuid(request.params.id)) {
      response.status(400).json({ error: 'id must be a valid UUID.' });
      return;
    }

    try {
      const engineer = await repository.findById(request.params.id);

      if (!engineer) {
        response.status(404).json({ error: 'Engineer not found.' });
        return;
      }

      response.status(200).json(engineer);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  });

  return engineerRouter;
}
