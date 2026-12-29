import express from 'express';
import { handleMalformedJson, handleUnexpectedError } from './middleware/json-error-handler.js';
import { buildEngineerRouter } from './routes/engineers/engineer.route.js';
import { healthRouter } from './routes/health/health.route.js';
import { buildIncidentRouter } from './routes/incidents/incident.route.js';
import { buildServiceRouter } from './routes/services/service.route.js';

const app = express();

app.use(express.json());
app.use(healthRouter);

app.use(buildServiceRouter());
app.use(buildEngineerRouter());
app.use(buildIncidentRouter());
app.use(handleMalformedJson);
app.use(handleUnexpectedError);

export { app };
