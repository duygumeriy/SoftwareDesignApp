import type { HourlyPassengerRecord, StationSummary, HourlyAggregate } from '@/types';
import { formatHourLabel } from '@/utils/formatters';

export type DateFilter = {
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;
  month?: string; // YYYY-MM
  date?: string; // single day
};

function filterByDate(records: HourlyPassengerRecord[], filter: DateFilter | undefined): HourlyPassengerRecord[] {
  if (!filter) return records;
  return records.filter((r) => {
    if (filter.date) return r.date === filter.date;
    if (filter.month) return r.date.startsWith(filter.month);
    if (filter.dateFrom && filter.dateTo) return r.date >= filter.dateFrom && r.date <= filter.dateTo;
    if (filter.dateFrom) return r.date >= filter.dateFrom;
    if (filter.dateTo) return r.date <= filter.dateTo;
    return true;
  });
}

/** Total passenger count in the given records */
export function getTotalPassengers(
  records: HourlyPassengerRecord[],
  dateFilter?: DateFilter
): number {
  const filtered = filterByDate(records, dateFilter);
  return filtered.reduce((sum, r) => sum + r.passengerCount, 0);
}

/** Busiest station (by total passengers) in the filtered set */
export function getBusiestStation(
  records: HourlyPassengerRecord[],
  dateFilter?: DateFilter
): StationSummary | null {
  const filtered = filterByDate(records, dateFilter);
  if (filtered.length === 0) return null;

  const byStation = new Map<string, { name: string; total: number; byHour: Map<number, number> }>();
  for (const r of filtered) {
    const cur = byStation.get(r.stationId);
    const byHour = cur?.byHour ?? new Map<number, number>();
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.passengerCount);
    byStation.set(r.stationId, {
      name: r.stationName,
      total: (cur?.total ?? 0) + r.passengerCount,
      byHour,
    });
  }

  type StationAcc = { stationId: string; stationName: string; total: number; byHour: Map<number, number> };
  let best: StationAcc | null = null;
  for (const [stationId, v] of byStation) {
    if (!best || v.total > best.total) {
      best = { stationId, stationName: v.name, total: v.total, byHour: v.byHour };
    }
  }
  if (!best) return null;

  let peakHour = 0;
  let peakHourCount = 0;
  best.byHour.forEach((count: number, hour: number) => {
    if (count > peakHourCount) {
      peakHourCount = count;
      peakHour = hour;
    }
  });

  const hourCount = best.byHour.size || 1;
  const totalFromHours = [...best.byHour.values()].reduce((a, b) => a + b, 0);
  return {
    stationId: best.stationId,
    stationName: best.stationName,
    totalPassengers: best.total,
    avgPassengersPerHour: totalFromHours / hourCount,
    peakHour,
    peakHourCount,
  };
}

/** Busiest hour (0-23) across all stations in the filtered set */
export function getBusiestHour(
  records: HourlyPassengerRecord[],
  dateFilter?: DateFilter
): { hour: number; total: number } | null {
  const filtered = filterByDate(records, dateFilter);
  if (filtered.length === 0) return null;

  const byHour = new Map<number, number>();
  for (const r of filtered) {
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.passengerCount);
  }

  let bestHour = 0;
  let bestTotal = 0;
  byHour.forEach((total, hour) => {
    if (total > bestTotal) {
      bestTotal = total;
      bestHour = hour;
    }
  });
  return { hour: bestHour, total: bestTotal };
}

/** Unique list of stations (id + name) from records */
export function getAvailableStations(records: HourlyPassengerRecord[]): { stationId: string; stationName: string }[] {
  const seen = new Set<string>();
  const out: { stationId: string; stationName: string }[] = [];
  for (const r of records) {
    if (seen.has(r.stationId)) continue;
    seen.add(r.stationId);
    out.push({ stationId: r.stationId, stationName: r.stationName });
  }
  out.sort((a, b) => a.stationName.localeCompare(b.stationName, 'tr'));
  return out;
}

/** Top N stations by total passengers */
export function getTopStations(
  records: HourlyPassengerRecord[],
  n: number,
  dateFilter?: DateFilter
): StationSummary[] {
  const filtered = filterByDate(records, dateFilter);
  if (filtered.length === 0) return [];

  const byStation = new Map<string, { name: string; total: number; byHour: Map<number, number> }>();
  for (const r of filtered) {
    const cur = byStation.get(r.stationId);
    const byHour = cur?.byHour ?? new Map<number, number>();
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.passengerCount);
    byStation.set(r.stationId, {
      name: r.stationName,
      total: (cur?.total ?? 0) + r.passengerCount,
      byHour,
    });
  }

  const summaries: StationSummary[] = [];
  byStation.forEach((v, stationId) => {
    let peakHour = 0;
    let peakHourCount = 0;
    v.byHour.forEach((count, hour) => {
      if (count > peakHourCount) {
        peakHourCount = count;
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
      peakHourCount,
    });
  });

  summaries.sort((a, b) => b.totalPassengers - a.totalPassengers);
  return summaries.slice(0, n);
}

/** Hourly series for a selected station (or all stations if stationId not given) — for charts */
export function getStationHourlySeries(
  records: HourlyPassengerRecord[],
  options: { stationId?: string; dateFilter?: DateFilter }
): HourlyAggregate[] {
  const filtered = filterByDate(records, options.dateFilter);
  let filteredByStation = filtered;
  if (options.stationId) {
    filteredByStation = filtered.filter((r) => r.stationId === options.stationId);
  }
  if (filteredByStation.length === 0) {
    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: formatHourLabel(hour),
      passengerCount: 0,
      stationId: options.stationId,
    }));
  }

  const byHour = new Map<number, number>();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  for (const r of filteredByStation) {
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.passengerCount);
  }

  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    passengerCount: byHour.get(hour) ?? 0,
    stationId: options.stationId,
  }));
}

/** Station summary for a single station */
export function getStationSummary(
  records: HourlyPassengerRecord[],
  stationId: string,
  dateFilter?: DateFilter
): StationSummary | null {
  const filtered = filterByDate(records, dateFilter).filter((r) => r.stationId === stationId);
  if (filtered.length === 0) return null;

  const byHour = new Map<number, number>();
  let total = 0;
  let stationName = '';
  for (const r of filtered) {
    stationName = r.stationName;
    total += r.passengerCount;
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.passengerCount);
  }
  let peakHour = 0;
  let peakHourCount = 0;
  byHour.forEach((count, hour) => {
    if (count > peakHourCount) {
      peakHourCount = count;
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
    peakHourCount,
  };
}

/** Unique dates in the dataset (for filter dropdowns) */
export function getAvailableDates(records: HourlyPassengerRecord[]): string[] {
  const set = new Set(records.map((r) => r.date));
  return Array.from(set).sort();
}

/** Unique months (YYYY-MM) in the dataset */
export function getAvailableMonths(records: HourlyPassengerRecord[]): string[] {
  const set = new Set(records.map((r) => r.date.slice(0, 7)));
  return Array.from(set).sort();
}
