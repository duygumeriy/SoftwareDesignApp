import type { HourlyPassengerRecord } from '@/types';
import { PASSENGER_DATA_URL } from '@/constants/data';
import { isApiMode } from '@/services/api/client';
import { getPassengers } from '@/services/api/analytics';

/** Raw row shape from JSON/CSV (matches convert-excel output) */
export interface RawPassengerRow {
  date: string;
  stationId: string;
  stationName: string;
  hour: number;
  passengerCount: number;
}

function isRawRow(row: unknown): row is RawPassengerRow {
  if (row == null || typeof row !== 'object') return false;
  const o = row as Record<string, unknown>;
  return (
    typeof o.date === 'string' &&
    typeof o.stationId === 'string' &&
    typeof o.stationName === 'string' &&
    typeof o.hour === 'number' &&
    (typeof o.passengerCount === 'number' || typeof o.passengerCount === 'string')
  );
}

function normalizeRecord(row: RawPassengerRow): HourlyPassengerRecord {
  return {
    date: String(row.date).trim(),
    stationId: String(row.stationId).trim(),
    stationName: String(row.stationName).trim(),
    hour: Number(row.hour) >= 0 && Number(row.hour) <= 23 ? Math.floor(Number(row.hour)) : 0,
    passengerCount: Math.max(0, Math.floor(Number(row.passengerCount))),
  };
}

/**
 * Load passenger data from API (when VITE_API_URL is set) or static JSON.
 */
export async function loadPassengerData(
  url: string = PASSENGER_DATA_URL
): Promise<HourlyPassengerRecord[]> {
  if (isApiMode()) {
    const data = await getPassengers();
    return data.map((r) => ({
      date: String(r.date).trim(),
      stationId: String(r.stationId).trim(),
      stationName: String(r.stationName).trim(),
      hour: Math.max(0, Math.min(23, Math.floor(Number(r.hour)))),
      passengerCount: Math.max(0, Math.floor(Number(r.passengerCount))),
    }));
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Veri yüklenemedi: ${res.status} ${res.statusText}`);
  }
  const raw = (await res.json()) as unknown;
  if (!Array.isArray(raw)) {
    throw new Error('Veri formatı geçersiz: dizi bekleniyor');
  }
  const records: HourlyPassengerRecord[] = [];
  for (const item of raw) {
    if (isRawRow(item)) {
      records.push(normalizeRecord(item));
    }
  }
  return records;
}
