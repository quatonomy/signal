import express from 'express';
import { prisma } from './db/prisma.js';
import { createEngineerRouter } from './routes/engineers/engineer.route.js';
import { healthRouter } from './routes/health/health.route.js';
import { createServiceRouter } from './routes/services/service.route.js';

const app = express();

app.use(express.json());
app.use(healthRouter);
app.use(
  createServiceRouter({
    create: (input) => prisma.service.create({ data: input }),
    findById: (id) => prisma.service.findUnique({ where: { id } }),
  }),
);
app.use(
  createEngineerRouter({
    create: (input) => prisma.engineer.create({ data: input }),
    findById: (id) => prisma.engineer.findUnique({ where: { id } }),
  }),
);

export { app };
