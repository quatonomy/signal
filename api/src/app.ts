import express from 'express';
import { healthRouter } from './routes/health/health.route.js';

const app = express();

app.use(healthRouter);

export { app };
