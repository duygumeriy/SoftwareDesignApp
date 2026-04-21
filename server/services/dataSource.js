/**
 * File-based data source. Read JSON from configured paths.
 * Swap this for DB/API adapters later without changing route handlers.
 */
import fs from 'fs/promises';
import { paths } from '../config.js';

async function readJSON(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** @returns {Promise<Array|null>} Passenger records or null if file missing */
export async function readPassengerData() {
  const data = await readJSON(paths.passengerData);
  return Array.isArray(data) ? data : null;
}

/** @returns {Promise<{ metadata: object, predictions: Array }|null>} */
export async function readPredictions() {
  return readJSON(paths.predictions);
}

/**
 * Prefer public/data/model-evaluation.json (written by train_model).
 * Fallback: build from ml/outputs/*.json if needed (optional).
 */
export async function readModelEvaluation() {
  let data = await readJSON(paths.modelEvaluation);
  if (data && data.summary) return data;
  // Optional: assemble from ml/outputs (not implemented here; use train_model output)
  return null;
}

export async function readEvaluationJson() {
  return readJSON(paths.evaluationJson);
}

export async function readStationMetrics() {
  const data = await readJSON(paths.stationMetrics);
  return Array.isArray(data) ? data : null;
}

export async function readHourMetrics() {
  const data = await readJSON(paths.hourMetrics);
  return Array.isArray(data) ? data : null;
}

export async function readPeakHourMetrics() {
  return readJSON(paths.peakHourMetrics);
}

export async function readComparisonSeries() {
  const data = await readJSON(paths.comparisonSeries);
  return Array.isArray(data) ? data : null;
}

export async function readTopErrors() {
  const data = await readJSON(paths.topErrors);
  return Array.isArray(data) ? data : null;
}
