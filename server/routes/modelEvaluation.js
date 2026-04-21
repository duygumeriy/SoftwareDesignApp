import { Router } from 'express';
import * as evaluationService from '../services/evaluationService.js';

const router = Router();

/** GET /api/model-evaluation/summary */
router.get('/summary', async (_req, res) => {
  try {
    const data = await evaluationService.getSummary();
    if (!data) return res.status(404).json({ error: 'Model evaluation not found' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Evaluation summary could not be loaded' });
  }
});

/** GET /api/model-evaluation/stations */
router.get('/stations', async (_req, res) => {
  try {
    const data = await evaluationService.getStationMetrics();
    res.json(data || []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Station metrics could not be loaded' });
  }
});

/** GET /api/model-evaluation/hours */
router.get('/hours', async (_req, res) => {
  try {
    const data = await evaluationService.getHourMetrics();
    res.json(data || []);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Hour metrics could not be loaded' });
  }
});

/** GET /api/model-evaluation/top-errors?limit=50 */
router.get('/top-errors', async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const data = await evaluationService.getTopErrors(limit);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Top errors could not be loaded' });
  }
});

/** GET /api/model-evaluation/comparison?stationId=...&limit=2000 */
router.get('/comparison', async (req, res) => {
  try {
    const stationId = req.query.stationId || null;
    const limit = Math.min(5000, Math.max(1, Number(req.query.limit) || 2000));
    const data = await evaluationService.getComparison(stationId, limit);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Comparison series could not be loaded' });
  }
});

/** GET /api/model-evaluation — full payload for frontend */
router.get('/', async (_req, res) => {
  try {
    const data = await evaluationService.getEvaluationPayload();
    if (!data) return res.status(404).json({ error: 'Model evaluation not found' });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Model evaluation could not be loaded' });
  }
});

export default router;
