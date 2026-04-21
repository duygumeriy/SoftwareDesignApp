import { Router } from 'express';
import * as forecastService from '../services/forecastService.js';

const router = Router();

/** GET /api/forecast/overview */
router.get('/overview', async (req, res) => {
  try {
    const query = {
      date: req.query.date,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await forecastService.getForecastOverview(query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Forecast overview could not be loaded' });
  }
});

/** GET /api/forecast/hourly?stationId=...&date=... */
router.get('/hourly', async (req, res) => {
  try {
    const options = {
      stationId: req.query.stationId || undefined,
      date: req.query.date,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await forecastService.getForecastHourly(options);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Forecast hourly could not be loaded' });
  }
});

/** GET /api/forecast/top-stations?n=10 */
router.get('/top-stations', async (req, res) => {
  try {
    const n = Math.min(100, Math.max(1, Number(req.query.n) || 10));
    const query = {
      date: req.query.date,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await forecastService.getForecastTopStations(n, query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Forecast top stations could not be loaded' });
  }
});

/** GET /api/forecast/range */
router.get('/range', async (_req, res) => {
  try {
    const data = await forecastService.getForecastRange();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Forecast range could not be loaded' });
  }
});

/** GET /api/forecast — full payload (metadata + predictions) for frontend */
router.get('/', async (_req, res) => {
  try {
    const data = await forecastService.getForecastPayload();
    if (!data) return res.status(404).json({ error: 'Forecast data not found' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Forecast could not be loaded' });
  }
});

/** POST /api/forecast/predict — on-demand prediction. Batch-backed: not implemented; return 501 with message. */
router.post('/predict', (_req, res) => {
  res.status(501).json({
    error: 'On-demand prediction not implemented',
    message: 'Forecasts are served from batch output. Run: python -m ml.predict_future --days 7',
  });
});

export default router;
