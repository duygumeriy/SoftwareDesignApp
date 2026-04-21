import { Router } from 'express';
import * as passengerService from '../services/passengerService.js';

const router = Router();

/** GET /api/passengers — raw records for frontend (optional filters) */
router.get('/', async (req, res) => {
  try {
    const query = {
      date: req.query.date,
      month: req.query.month,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    };
    const data = await passengerService.getRecords(query);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Passenger data could not be loaded' });
  }
});

export default router;
