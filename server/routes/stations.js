import { Router } from 'express';
import * as passengerService from '../services/passengerService.js';

const router = Router();

/** GET /api/stations — list all stations */
router.get('/', async (_req, res) => {
  try {
    const list = await passengerService.getStations();
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Stations list could not be loaded' });
  }
});

/** GET /api/stations/:stationId — single station info */
router.get('/:stationId', async (req, res) => {
  try {
    const station = await passengerService.getStationById(req.params.stationId);
    if (!station) return res.status(404).json({ error: 'Station not found' });
    res.json(station);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Station could not be loaded' });
  }
});

export default router;
