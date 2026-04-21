import { Router } from 'express';
import * as passengerService from '../services/passengerService.js';

const router = Router();

/** GET /api/analytics/overview — total, busiest station, busiest hour, station count */
router.get('/overview', async (req, res) => {
  try {
    const query = {
      date: req.query.date,
      month: req.query.month,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await passengerService.getOverview(query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analytics overview could not be loaded' });
  }
});

/** GET /api/analytics/hourly-distribution */
router.get('/hourly-distribution', async (req, res) => {
  try {
    const query = {
      date: req.query.date,
      month: req.query.month,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await passengerService.getHourlyDistribution(query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Hourly distribution could not be loaded' });
  }
});

/** GET /api/analytics/top-stations?n=10&month=... */
router.get('/top-stations', async (req, res) => {
  try {
    const n = Math.min(100, Math.max(1, Number(req.query.n) || 10));
    const query = {
      date: req.query.date,
      month: req.query.month,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await passengerService.getTopStations(n, query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Top stations could not be loaded' });
  }
});

/** GET /api/analytics/station-summary?stationId=... */
router.get('/station-summary', async (req, res) => {
  try {
    const stationId = req.query.stationId;
    if (!stationId) return res.status(400).json({ error: 'stationId required' });
    const query = {
      date: req.query.date,
      month: req.query.month,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await passengerService.getStationSummary(stationId, query);
    if (!data) return res.status(404).json({ error: 'Station not found or no data' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Station summary could not be loaded' });
  }
});

/** GET /api/analytics/available-months */
router.get('/available-months', async (_req, res) => {
  try {
    const data = await passengerService.getAvailableMonths();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Available months could not be loaded' });
  }
});

export default router;
