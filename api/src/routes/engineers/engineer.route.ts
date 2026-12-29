import { Router } from 'express';
import type { RequestHandler } from 'express';
import { prisma } from '../../db/prisma.js';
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
  findMany(): Promise<EngineerRecord[]>;
};

const prismaEngineerRepository: EngineerRepository = {
  create: (input) => prisma.engineer.create({ data: input }),
  findById: (id) => prisma.engineer.findUnique({ where: { id } }),
  findMany: () => prisma.engineer.findMany(),
};

export function buildEngineerRouter(
  repository: EngineerRepository = prismaEngineerRepository,
): Router {
  const engineerRouter = Router();

  const createEngineer: RequestHandler = async (request, response, next) => {
    try {
      const engineer = await repository.create(parseEngineerInput(request.body));
      response.status(201).json(engineer);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const getEngineers: RequestHandler = async (request, response, next) => {
    try {
      const engineers = await repository.findMany();
      response.status(200).json(engineers);
    } catch (error) {
      respondToResourceError(error, response, next);
    }
  };

  const getEngineerById: RequestHandler<{ id: string }> = async (request, response, next) => {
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
  };

  engineerRouter.post('/engineers', createEngineer);
  engineerRouter.get('/engineers', getEngineers);
  engineerRouter.get('/engineers/:id', getEngineerById);

  return engineerRouter;
}
