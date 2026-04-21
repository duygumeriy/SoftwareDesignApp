/**
 * Forecast service. Serves batch predictions from file; no training in API.
 */
import { readPredictions } from './dataSource.js';

function filterByDate(predictions, { date, dateFrom, dateTo } = {}) {
  if (!date && !dateFrom && !dateTo) return predictions;
  return predictions.filter((r) => {
    if (date) return r.date === date;
    if (dateFrom && dateTo) return r.date >= dateFrom && r.date <= dateTo;
    if (dateFrom) return r.date >= dateFrom;
    if (dateTo) return r.date <= dateTo;
    return true;
  });
}

/** Full payload (metadata + predictions) for frontend */
export async function getForecastPayload() {
  return readPredictions();
}

/** Overview: total predicted, busiest station, busiest hour, date range */
export async function getForecastOverview(query = {}) {
  const payload = await readPredictions();
  if (!payload || !Array.isArray(payload.predictions)) {
    return {
      totalPredicted: 0,
      busiestStation: null,
      busiestHour: null,
      dateRange: null,
      metadata: null,
    };
  }
  const predictions = filterByDate(payload.predictions, query);
  if (!predictions.length) {
    return {
      totalPredicted: 0,
      busiestStation: null,
      busiestHour: null,
      dateRange: payload.metadata ? { from: payload.metadata.forecastStartDate, to: payload.metadata.forecastEndDate } : null,
      metadata: payload.metadata,
    };
  }

  const byStation = new Map();
  const byHour = new Map();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  const dates = new Set();

  for (const r of predictions) {
    dates.add(r.date);
    const count = r.predictedPassengerCount ?? 0;
    const cur = byStation.get(r.stationId) || { name: r.stationName, total: 0 };
    cur.total += count;
    byStation.set(r.stationId, cur);
    byHour.set(r.hour, byHour.get(r.hour) + count);
  }

  let busiestStation = null;
  byStation.forEach((v, stationId) => {
    if (!busiestStation || v.total > busiestStation.total) {
      busiestStation = { stationId, stationName: v.name, total: v.total };
    }
  });

  let busiestHour = null;
  byHour.forEach((total, hour) => {
    if (!busiestHour || total > busiestHour.total) {
      busiestHour = { hour, total };
    }
  });

  const dateList = Array.from(dates).sort();
  return {
    totalPredicted: predictions.reduce((s, r) => s + (r.predictedPassengerCount || 0), 0),
    busiestStation,
    busiestHour,
    dateRange: dateList.length ? { from: dateList[0], to: dateList[dateList.length - 1] } : null,
    metadata: payload.metadata,
  };
}

/** Hourly series (optionally by station and date) */
export async function getForecastHourly(options = {}) {
  const payload = await readPredictions();
  if (!payload || !Array.isArray(payload.predictions)) {
    return Array.from({ length: 24 }, (h) => ({ hour: h, label: `${String(h).padStart(2, '0')}:00`, passengerCount: 0 }));
  }
  let list = filterByDate(payload.predictions, options);
  if (options.stationId) list = list.filter((r) => r.stationId === options.stationId);

  const byHour = new Map();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  for (const r of list) {
    byHour.set(r.hour, byHour.get(r.hour) + (r.predictedPassengerCount || 0));
  }
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    passengerCount: byHour.get(hour) || 0,
  }));
}

/** Top N stations by predicted total */
export async function getForecastTopStations(n = 10, query = {}) {
  const payload = await readPredictions();
  if (!payload || !Array.isArray(payload.predictions)) return [];
  const list = filterByDate(payload.predictions, query);
  const byStation = new Map();
  for (const r of list) {
    const cur = byStation.get(r.stationId) || { name: r.stationName, total: 0 };
    cur.total += r.predictedPassengerCount || 0;
    byStation.set(r.stationId, cur);
  }
  const out = [];
  byStation.forEach((v, stationId) => out.push({ stationId, stationName: v.name, total: v.total }));
  out.sort((a, b) => b.total - a.total);
  return out.slice(0, n);
}

/** Forecast date range from metadata */
export async function getForecastRange() {
  const payload = await readPredictions();
  if (!payload || !payload.metadata) return null;
  return {
    from: payload.metadata.forecastStartDate,
    to: payload.metadata.forecastEndDate,
  };
}
