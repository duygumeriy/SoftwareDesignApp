import type { ForecastResponse, ForecastRecord } from '@/types';
import { PREDICTIONS_DATA_URL } from '@/constants/data';
import { isApiMode } from '@/services/api/client';
import { getForecast } from '@/services/api/forecast';

function isForecastRecord(row: unknown): row is ForecastRecord {
  if (row == null || typeof row !== 'object') return false;
  const o = row as Record<string, unknown>;
  return (
    typeof o.date === 'string' &&
    typeof o.stationId === 'string' &&
    typeof o.stationName === 'string' &&
    typeof o.hour === 'number' &&
    (typeof o.predictedPassengerCount === 'number' || typeof o.predictedPassengerCount === 'string')
  );
}

function normalizeResponse(raw: ForecastResponse | null): ForecastResponse | null {
  if (!raw || !raw.predictions) return null;
  const valid: ForecastRecord[] = raw.predictions
    .filter((item): item is ForecastRecord => isForecastRecord(item))
    .map((item) => ({
      date: String(item.date).trim(),
      stationId: String(item.stationId).trim(),
      stationName: String(item.stationName).trim(),
      hour: Math.max(0, Math.min(23, Math.floor(Number(item.hour)))),
      predictedPassengerCount: Math.max(0, Math.floor(Number(item.predictedPassengerCount))),
    }));
  return {
    metadata: raw.metadata ?? {
      modelType: 'Unknown',
      generatedAt: '',
      forecastStartDate: '',
      forecastEndDate: '',
    },
    predictions: valid,
  };
}

/**
 * Load forecast data from API (when VITE_API_URL is set) or static JSON.
 */
export async function loadPredictions(
  url: string = PREDICTIONS_DATA_URL
): Promise<ForecastResponse | null> {
  if (isApiMode()) {
    const data = await getForecast();
    return normalizeResponse(data);
  }
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Tahmin verisi yüklenemedi: ${res.status} ${res.statusText}`);
  }
  const raw = (await res.json()) as unknown;
  if (raw == null || typeof raw !== 'object') return null;
  return normalizeResponse(raw as ForecastResponse);
}
