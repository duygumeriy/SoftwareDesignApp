/**
 * Model evaluation service. Serves from model-evaluation.json (or ml/outputs).
 */
import {
  readModelEvaluation,
  readComparisonSeries,
  readTopErrors,
  readStationMetrics,
  readHourMetrics,
} from './dataSource.js';

/** Full evaluation payload (for frontend 1:1) */
export async function getEvaluationPayload() {
  return readModelEvaluation();
}

/** Summary only */
export async function getSummary() {
  const data = await readModelEvaluation();
  return data?.summary ?? null;
}

/** Station-level metrics */
export async function getStationMetrics() {
  const data = await readModelEvaluation();
  if (data?.stationMetrics) return data.stationMetrics;
  return readStationMetrics();
}

/** Hour-level metrics (0-23) */
export async function getHourMetrics() {
  const data = await readModelEvaluation();
  if (data?.hourMetrics) return data.hourMetrics;
  return readHourMetrics();
}

/** Peak vs off-peak */
export async function getPeakHourMetrics() {
  const data = await readModelEvaluation();
  return data?.peakHourMetrics ?? null;
}

/** Top error cases */
export async function getTopErrors(limit = 50) {
  const data = await readModelEvaluation();
  const list = data?.topErrors ?? (await readTopErrors());
  if (!Array.isArray(list)) return [];
  return list.slice(0, limit);
}

/** Comparison series, optionally filtered by stationId */
export async function getComparison(stationId = null, limit = 2000) {
  const data = await readModelEvaluation();
  let list = data?.comparisonSeries ?? (await readComparisonSeries());
  if (!Array.isArray(list)) return [];
  if (stationId) list = list.filter((r) => r.stationId === stationId);
  return list.slice(0, limit);
}
