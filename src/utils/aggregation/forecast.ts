import type { ForecastRecord, HourlyAggregate } from '@/types';
import { formatHourLabel } from '@/utils/formatters';

export type ForecastDateFilter = {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
};

function filterByDate(
  records: ForecastRecord[],
  filter: ForecastDateFilter | undefined
): ForecastRecord[] {
  if (!filter) return records;
  return records.filter((r) => {
    if (filter.date) return r.date === filter.date;
    if (filter.dateFrom && filter.dateTo) return r.date >= filter.dateFrom && r.date <= filter.dateTo;
    if (filter.dateFrom) return r.date >= filter.dateFrom;
    if (filter.dateTo) return r.date <= filter.dateTo;
    return true;
  });
}

/** Toplam tahmini yolcu (filtreye göre) */
export function getTotalPredicted(
  records: ForecastRecord[],
  filter?: ForecastDateFilter
): number {
  const filtered = filterByDate(records, filter);
  return filtered.reduce((sum, r) => sum + r.predictedPassengerCount, 0);
}

/** Tahminlerde en yoğun durak (toplam tahmine göre) */
export function getForecastBusiestStation(
  records: ForecastRecord[],
  filter?: ForecastDateFilter
): { stationId: string; stationName: string; total: number } | null {
  const filtered = filterByDate(records, filter);
  if (filtered.length === 0) return null;
  const byStation = new Map<string, { name: string; total: number }>();
  for (const r of filtered) {
    const cur = byStation.get(r.stationId);
    byStation.set(r.stationId, {
      name: r.stationName,
      total: (cur?.total ?? 0) + r.predictedPassengerCount,
    });
  }
  let best: { stationId: string; stationName: string; total: number } | null = null;
  byStation.forEach((v, stationId) => {
    if (!best || v.total > best.total) {
      best = { stationId, stationName: v.name, total: v.total };
    }
  });
  return best;
}

/** Tahminlerde en yoğun saat (tüm duraklar toplam) */
export function getForecastBusiestHour(
  records: ForecastRecord[],
  filter?: ForecastDateFilter
): { hour: number; total: number } | null {
  const filtered = filterByDate(records, filter);
  if (filtered.length === 0) return null;
  const byHour = new Map<number, number>();
  for (const r of filtered) {
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.predictedPassengerCount);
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

/** Belirli bir tarih için tahmin (örn. yarın) — en yoğun saat */
export function getForecastBusiestHourForDate(
  records: ForecastRecord[],
  date: string
): { hour: number; total: number } | null {
  return getForecastBusiestHour(records, { date });
}

/** Seçili durak için saatlik tahmin serisi (grafik için) */
export function getForecastHourlySeries(
  records: ForecastRecord[],
  options: { stationId?: string; date?: string; dateFrom?: string; dateTo?: string }
): HourlyAggregate[] {
  let filtered = records;
  if (options.stationId) filtered = filtered.filter((r) => r.stationId === options.stationId);
  if (options.date) filtered = filtered.filter((r) => r.date === options.date);
  const dateFrom = options.dateFrom;
  const dateTo = options.dateTo;
  if (dateFrom != null) filtered = filtered.filter((r) => r.date >= dateFrom);
  if (dateTo != null) filtered = filtered.filter((r) => r.date <= dateTo);

  const byHour = new Map<number, number>();
  for (let h = 0; h < 24; h++) byHour.set(h, 0);
  for (const r of filtered) {
    const prev = byHour.get(r.hour) ?? 0;
    byHour.set(r.hour, prev + r.predictedPassengerCount);
  }
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    passengerCount: byHour.get(hour) ?? 0,
    stationId: options.stationId,
  }));
}

/** Tahmin tarihleri (benzersiz) */
export function getForecastDates(records: ForecastRecord[]): string[] {
  const set = new Set(records.map((r) => r.date));
  return Array.from(set).sort();
}

/** Tahminlerde ilk ve son tarih */
export function getForecastDateRange(records: ForecastRecord[]): { from: string; to: string } | null {
  const dates = getForecastDates(records);
  if (dates.length === 0) return null;
  return { from: dates[0], to: dates[dates.length - 1] };
}

/** Top N tahmini en yoğun duraklar (toplam tahmine göre) */
export function getTopForecastStations(
  records: ForecastRecord[],
  n: number,
  filter?: ForecastDateFilter
): { stationId: string; stationName: string; total: number }[] {
  const filtered = filterByDate(records, filter);
  const byStation = new Map<string, { name: string; total: number }>();
  for (const r of filtered) {
    const cur = byStation.get(r.stationId);
    byStation.set(r.stationId, {
      name: r.stationName,
      total: (cur?.total ?? 0) + r.predictedPassengerCount,
    });
  }
  const list = Array.from(byStation.entries()).map(([stationId, v]) => ({
    stationId,
    stationName: v.name,
    total: v.total,
  }));
  list.sort((a, b) => b.total - a.total);
  return list.slice(0, n);
}
