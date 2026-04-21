import type { HourlyPassengerRecord } from '@/types';
import { apiGet, getApiBase } from './client';

export interface OverviewResponse {
  totalPassengers: number;
  busiestStation: { stationId: string; stationName: string; totalPassengers: number } | null;
  busiestHour: { hour: number; total: number } | null;
  stationCount: number;
}

export interface HourlyDistributionItem {
  hour: number;
  label: string;
  passengerCount: number;
}

export interface StationSummaryResponse {
  stationId: string;
  stationName: string;
  totalPassengers: number;
  avgPassengersPerHour: number;
  peakHour: number;
  peakHourCount: number;
}

function queryString(options?: { date?: string; month?: string; dateFrom?: string; dateTo?: string }): Record<string, string> {
  if (!options) return {};
  const q: Record<string, string> = {};
  if (options.date) q.date = options.date;
  if (options.month) q.month = options.month;
  if (options.dateFrom) q.dateFrom = options.dateFrom;
  if (options.dateTo) q.dateTo = options.dateTo;
  return q;
}

/** Raw passenger records (for hooks that aggregate client-side) */
export async function getPassengers(options?: {
  date?: string;
  month?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<HourlyPassengerRecord[]> {
  const base = getApiBase();
  if (!base) return []; // caller will use static file
  const data = await apiGet<HourlyPassengerRecord[]>('/api/passengers', queryString(options));
  return Array.isArray(data) ? data : [];
}

export async function getOverview(options?: Parameters<typeof queryString>[0]): Promise<OverviewResponse> {
  return apiGet<OverviewResponse>('/api/analytics/overview', queryString(options));
}

export async function getHourlyDistribution(options?: Parameters<typeof queryString>[0]): Promise<HourlyDistributionItem[]> {
  return apiGet<HourlyDistributionItem[]>('/api/analytics/hourly-distribution', queryString(options));
}

export async function getTopStations(n: number, options?: Parameters<typeof queryString>[0]): Promise<StationSummaryResponse[]> {
  return apiGet<StationSummaryResponse[]>('/api/analytics/top-stations', { ...queryString(options), n: String(n) });
}

export async function getStationSummary(stationId: string, options?: Parameters<typeof queryString>[0]): Promise<StationSummaryResponse | null> {
  return apiGet<StationSummaryResponse>('/api/analytics/station-summary', { stationId, ...queryString(options) });
}

export async function getAvailableMonths(): Promise<string[]> {
  return apiGet<string[]>('/api/analytics/available-months');
}
