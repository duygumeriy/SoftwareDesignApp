/**
 * Passenger/analytics service. Uses dataSource; no direct file access in routes.
 */
import { readPassengerData } from './dataSource.js';

function filterByDate(records, { date, month, dateFrom, dateTo } = {}) {
  if (!date && !month && !dateFrom && !dateTo) return records;
  return records.filter((r) => {
    if (date) return r.date === date;
    if (month) return r.date.startsWith(month);
    if (dateFrom && dateTo) return r.date >= dateFrom && r.date <= dateTo;
    if (dateFrom) return r.date >= dateFrom;
    if (dateTo) return r.date <= dateTo;
    return true;
  });
}

function formatHourLabel(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

/** All records (optionally filtered). For frontend raw use. */
export async function getRecords(query = {}) {
  const data = await readPassengerData();
  if (!data || !data.length) return [];
  return filterByDate(data, query);
}

/** Unique stations from data */
export async function getStations() {
  const data = await readPassengerData();
  if (!data || !data.length) return [];
  const seen = new Set();
  const out = [];
  for (const r of data) {
    if (seen.has(r.stationId)) continue;
    seen.add(r.stationId);
    out.push({ stationId: r.stationId, stationName: r.stationName });
  }
  out.sort((a, b) => (a.stationName || '').localeCompare(b.stationName || '', 'tr'));
  return out;
}

/** Single station by id */
export async function getStationById(stationId) {
  const list = await getStations();
  return list.find((s) => s.stationId === stationId) || null;
}

/** Overview: total, busiest station, busiest hour, station count */
export async function getOverview(query = {}) {
  const records = await getRecords(query);
  if (!records.length) {
    return {
      totalPassengers: 0,
      busiestStation: null,
      busiestHour: null,
      stationCount: 0,
    };
  }

  const byStation = new Map();
  const byHour = new Map();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);

  for (const r of records) {
    const cur = byStation.get(r.stationId) || { name: r.stationName, total: 0 };
    cur.total += r.passengerCount;
    byStation.set(r.stationId, cur);
    byHour.set(r.hour, byHour.get(r.hour) + r.passengerCount);
  }

  let busiestStation = null;
  for (const [stationId, v] of byStation) {
    if (!busiestStation || v.total > busiestStation.total) {
      busiestStation = { stationId, stationName: v.name, totalPassengers: v.total };
    }
  }

  let busiestHour = null;
  byHour.forEach((total, hour) => {
    if (!busiestHour || total > busiestHour.total) {
      busiestHour = { hour, total };
    }
  });

  return {
    totalPassengers: records.reduce((s, r) => s + r.passengerCount, 0),
    busiestStation,
    busiestHour,
    stationCount: byStation.size,
  };
}

/** Hourly distribution (0-23) for chart */
export async function getHourlyDistribution(query = {}) {
  const records = await getRecords(query);
  const byHour = new Map();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  for (const r of records) {
    byHour.set(r.hour, byHour.get(r.hour) + r.passengerCount);
  }
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    passengerCount: byHour.get(hour) || 0,
  }));
}

/** Top N stations by total passengers */
export async function getTopStations(n = 10, query = {}) {
  const records = await getRecords(query);
  if (!records.length) return [];

  const byStation = new Map();
  for (const r of records) {
    const cur = byStation.get(r.stationId) || { name: r.stationName, total: 0, byHour: new Map() };
    cur.total += r.passengerCount;
    cur.byHour.set(r.hour, (cur.byHour.get(r.hour) || 0) + r.passengerCount);
    byStation.set(r.stationId, cur);
  }

  const summaries = [];
  byStation.forEach((v, stationId) => {
    let peakHour = 0;
    let peakCount = 0;
    v.byHour.forEach((count, hour) => {
      if (count > peakCount) {
        peakCount = count;
        peakHour = hour;
      }
    });
    const hourCount = v.byHour.size || 1;
    const totalFromHours = [...v.byHour.values()].reduce((a, b) => a + b, 0);
    summaries.push({
      stationId,
      stationName: v.name,
      totalPassengers: v.total,
      avgPassengersPerHour: totalFromHours / hourCount,
      peakHour,
      peakHourCount: peakCount,
    });
  });
  summaries.sort((a, b) => b.totalPassengers - a.totalPassengers);
  return summaries.slice(0, n);
}

/** Summary for one station */
export async function getStationSummary(stationId, query = {}) {
  const records = await getRecords(query);
  const filtered = records.filter((r) => r.stationId === stationId);
  if (!filtered.length) return null;

  const byHour = new Map();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  let total = 0;
  let stationName = '';
  for (const r of filtered) {
    stationName = r.stationName;
    total += r.passengerCount;
    byHour.set(r.hour, byHour.get(r.hour) + r.passengerCount);
  }
  let peakHour = 0;
  let peakCount = 0;
  byHour.forEach((count, hour) => {
    if (count > peakCount) {
      peakCount = count;
      peakHour = hour;
    }
  });
  const hourCount = byHour.size || 1;
  const totalFromHours = [...byHour.values()].reduce((a, b) => a + b, 0);
  return {
    stationId,
    stationName,
    totalPassengers: total,
    avgPassengersPerHour: totalFromHours / hourCount,
    peakHour,
    peakHourCount: peakCount,
  };
}

/** Unique months (YYYY-MM) in data */
export async function getAvailableMonths() {
  const data = await readPassengerData();
  if (!data || !data.length) return [];
  const set = new Set(data.map((r) => (r.date || '').slice(0, 7)));
  return Array.from(set).filter(Boolean).sort();
}
