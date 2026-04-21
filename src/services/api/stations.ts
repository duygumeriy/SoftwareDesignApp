import { apiGet, getApiBase } from './client';

export interface StationItem {
  stationId: string;
  stationName: string;
}

/** List all stations */
export async function getStations(): Promise<StationItem[]> {
  const base = getApiBase();
  if (!base) return [];
  return apiGet<StationItem[]>('/api/stations');
}

/** Single station by id */
export async function getStationById(stationId: string): Promise<StationItem | null> {
  try {
    return await apiGet<StationItem>(`/api/stations/${encodeURIComponent(stationId)}`);
  } catch {
    return null;
  }
}
