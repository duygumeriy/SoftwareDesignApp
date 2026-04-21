import { useState, useEffect, useMemo } from 'react';
import type { ForecastRecord, ForecastResponse } from '@/types';
import { loadPredictions } from '@/services/data/predictionLoader';
import type { ForecastDateFilter } from '@/utils/aggregation/forecast';
import {
  getTotalPredicted,
  getForecastBusiestStation,
  getForecastBusiestHour,
  getForecastHourlySeries,
  getForecastDates,
  getForecastDateRange,
  getTopForecastStations,
} from '@/utils/aggregation/forecast';

export interface UsePassengerForecastOptions {
  dateFilter?: ForecastDateFilter;
  selectedStationId?: string | null;
  /** First date in forecast (e.g. "tomorrow") for "Yarın En Yoğun Saat" */
  targetDate?: string | null;
  topN?: number;
}

export interface UsePassengerForecastResult {
  response: ForecastResponse | null;
  predictions: ForecastRecord[];
  loading: boolean;
  error: string | null;
  totalPredicted: number;
  forecastBusiestStation: { stationId: string; stationName: string; total: number } | null;
  forecastBusiestHour: { hour: number; total: number } | null;
  /** Busiest hour for a specific date (e.g. tomorrow) */
  targetDateBusiestHour: { hour: number; total: number } | null;
  forecastHourlySeries: { hour: number; label: string; passengerCount: number; stationId?: string }[];
  forecastDates: string[];
  forecastDateRange: { from: string; to: string } | null;
  topForecastStations: { stationId: string; stationName: string; total: number }[];
  firstForecastDate: string | null;
  forecastHourlySeriesFirstDate: { hour: number; label: string; passengerCount: number; stationId?: string }[];
  refetch: () => void;
}

export function usePassengerForecast(
  options: UsePassengerForecastOptions = {}
): UsePassengerForecastResult {
  const {
    dateFilter,
    selectedStationId,
    targetDate,
    topN = 10,
  } = options;

  const [response, setResponse] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useMemo(() => async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadPredictions();
      setResponse(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tahmin verisi yüklenemedi');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const predictions = response?.predictions ?? [];

  const totalPredicted = useMemo(
    () => getTotalPredicted(predictions, dateFilter),
    [predictions, dateFilter]
  );
  const forecastBusiestStation = useMemo(
    () => getForecastBusiestStation(predictions, dateFilter),
    [predictions, dateFilter]
  );
  const forecastBusiestHour = useMemo(
    () => getForecastBusiestHour(predictions, dateFilter),
    [predictions, dateFilter]
  );
  const forecastDates = useMemo(() => getForecastDates(predictions), [predictions]);
  const dateForTomorrow = targetDate ?? forecastDates[0] ?? null;
  const targetDateBusiestHour = useMemo(
    () => (dateForTomorrow ? getForecastBusiestHour(predictions, { date: dateForTomorrow }) : null),
    [predictions, dateForTomorrow]
  );
  const forecastHourlySeries = useMemo(
    () =>
      getForecastHourlySeries(predictions, {
        stationId: selectedStationId ?? undefined,
        date: dateFilter?.date,
        dateFrom: dateFilter?.dateFrom,
        dateTo: dateFilter?.dateTo,
      }),
    [predictions, selectedStationId, dateFilter]
  );
  const forecastDateRange = useMemo(() => getForecastDateRange(predictions), [predictions]);
  const topForecastStations = useMemo(
    () => getTopForecastStations(predictions, topN, dateFilter),
    [predictions, topN, dateFilter]
  );

  const firstForecastDate = forecastDates[0] ?? null;
  const forecastHourlySeriesFirstDate = useMemo(
    () =>
      firstForecastDate
        ? getForecastHourlySeries(predictions, {
            stationId: selectedStationId ?? undefined,
            date: firstForecastDate,
          })
        : [],
    [predictions, selectedStationId, firstForecastDate]
  );

  return {
    response,
    predictions,
    loading,
    error,
    totalPredicted,
    forecastBusiestStation,
    forecastBusiestHour,
    targetDateBusiestHour,
    forecastHourlySeries,
    forecastDates,
    forecastDateRange,
    topForecastStations,
    firstForecastDate,
    forecastHourlySeriesFirstDate,
    refetch: load,
  };
}
