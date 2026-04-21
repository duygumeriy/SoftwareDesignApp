import type { ForecastResponse } from '@/types';
import { apiGet, getApiBase } from './client';

/** Full forecast payload (metadata + predictions) */
export async function getForecast(): Promise<ForecastResponse | null> {
  const base = getApiBase();
  if (!base) return null; // caller will use static file
  try {
    const data = await apiGet<ForecastResponse>('/api/forecast');
    return data;
  } catch {
    return null;
  }
}

export interface ForecastOverviewResponse {
  totalPredicted: number;
  busiestStation: { stationId: string; stationName: string; total: number } | null;
  busiestHour: { hour: number; total: number } | null;
  dateRange: { from: string; to: string } | null;
  metadata: ForecastResponse['metadata'] | null;
}

export async function getForecastOverview(options?: { date?: string; dateFrom?: string; dateTo?: string }): Promise<ForecastOverviewResponse> {
  const q: Record<string, string> = {};
  if (options?.date) q.date = options.date;
  if (options?.dateFrom) q.dateFrom = options.dateFrom;
  if (options?.dateTo) q.dateTo = options.dateTo;
  return apiGet<ForecastOverviewResponse>('/api/forecast/overview', q);
}

export async function getForecastHourly(options?: { stationId?: string; date?: string }): Promise<{ hour: number; label: string; passengerCount: number }[]> {
  const q: Record<string, string> = {};
  if (options?.stationId) q.stationId = options.stationId;
  if (options?.date) q.date = options.date;
  return apiGet('/api/forecast/hourly', q);
}

export async function getForecastTopStations(n: number): Promise<{ stationId: string; stationName: string; total: number }[]> {
  return apiGet('/api/forecast/top-stations', { n: String(n) });
}

export async function getForecastRange(): Promise<{ from: string; to: string } | null> {
  return apiGet('/api/forecast/range');
}
