/**
 * Kayseri Rail API — backend entry point.
 * Serves analytics, forecast, and model evaluation from file-based data.
 * Run: node server/index.js  (or npm run server)
 */
import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import stationsRouter from './routes/stations.js';
import analyticsRouter from './routes/analytics.js';
import passengersRouter from './routes/passengers.js';
import forecastRouter from './routes/forecast.js';
import modelEvaluationRouter from './routes/modelEvaluation.js';
import { config } from './config.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/', healthRouter);
app.use('/api/stations', stationsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/passengers', passengersRouter);
app.use('/api/forecast', forecastRouter);
app.use('/api/model-evaluation', modelEvaluationRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Kayseri Rail API listening on http://localhost:${config.port}`);
  console.log(`  GET /health`);
  console.log(`  GET /api/stations, /api/stations/:id`);
  console.log(`  GET /api/analytics/overview, hourly-distribution, top-stations, station-summary, available-months`);
  console.log(`  GET /api/passengers`);
  console.log(`  GET /api/forecast, /api/forecast/overview, hourly, top-stations, range`);
  console.log(`  GET /api/model-evaluation, summary, stations, hours, top-errors, comparison`);
});
