import { useState, useEffect, useMemo } from 'react';
import type { HourlyPassengerRecord, StationSummary, HourlyAggregate } from '@/types';
import { loadPassengerData } from '@/services/data/passengerLoader';
import type { DateFilter } from '@/utils/aggregation';
import {
  getTotalPassengers,
  getBusiestStation,
  getBusiestHour,
  getAvailableStations,
  getTopStations,
  getStationHourlySeries,
  getStationSummary,
  getAvailableDates,
  getAvailableMonths,
} from '@/utils/aggregation';

export interface UsePassengerAnalyticsOptions {
  dateFilter?: DateFilter;
  selectedStationId: string | null;
  topN?: number;
}

export interface UsePassengerAnalyticsResult {
  records: HourlyPassengerRecord[];
  loading: boolean;
  error: string | null;
  totalPassengers: number;
  busiestStation: StationSummary | null;
  busiestHour: { hour: number; total: number } | null;
  stationCount: number;
  availableStations: { stationId: string; stationName: string }[];
  topStations: StationSummary[];
  stationHourlySeries: HourlyAggregate[];
  selectedStationSummary: StationSummary | null;
  availableDates: string[];
  availableMonths: string[];
  refetch: () => void;
}

export function usePassengerAnalytics(
  options: UsePassengerAnalyticsOptions
): UsePassengerAnalyticsResult {
  const { dateFilter, selectedStationId, topN = 10 } = options;
  const [records, setRecords] = useState<HourlyPassengerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useMemo(
    () => async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await loadPassengerData();
        setRecords(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Veri yüklenemedi');
        setRecords([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const totalPassengers = useMemo(
    () => getTotalPassengers(records, dateFilter),
    [records, dateFilter]
  );
  const busiestStation = useMemo(
    () => getBusiestStation(records, dateFilter),
    [records, dateFilter]
  );
  const busiestHour = useMemo(
    () => getBusiestHour(records, dateFilter),
    [records, dateFilter]
  );
  const availableStations = useMemo(() => getAvailableStations(records), [records]);
  const stationCount = availableStations.length;
  const topStations = useMemo(
    () => getTopStations(records, topN, dateFilter),
    [records, topN, dateFilter]
  );
  const stationHourlySeries = useMemo(
    () =>
      getStationHourlySeries(records, {
        stationId: selectedStationId ?? undefined,
        dateFilter,
      }),
    [records, selectedStationId, dateFilter]
  );
  const selectedStationSummary = useMemo(
    () =>
      selectedStationId
        ? getStationSummary(records, selectedStationId, dateFilter)
        : null,
    [records, selectedStationId, dateFilter]
  );
  const availableDates = useMemo(() => getAvailableDates(records), [records]);
  const availableMonths = useMemo(() => getAvailableMonths(records), [records]);

  return {
    records,
    loading,
    error,
    totalPassengers,
    busiestStation,
    busiestHour,
    stationCount,
    availableStations,
    topStations,
    stationHourlySeries,
    selectedStationSummary,
    availableDates,
    availableMonths,
    refetch: load,
  };
}
