import { useState, useEffect, useMemo } from 'react';
import { loadModelEvaluation } from '@/services/data/evaluationLoader';
import type {
  ModelEvaluationPayload,
  StationEvaluationMetric,
  HourEvaluationMetric,
  ComparisonRecord,
} from '@/types';

export interface UseModelEvaluationResult {
  data: ModelEvaluationPayload | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  /** Filtered station metrics (by search/sort) */
  filteredStationMetrics: StationEvaluationMetric[];
  /** Hour metrics for chart (0–23) */
  hourMetricsForChart: HourEvaluationMetric[];
  /** Comparison series aggregated by hour for chart (optional: by station) */
  comparisonByHour: { hour: number; label: string; actual: number; predicted: number }[];
  /** Comparison for selected station (if stationId set) */
  comparisonForStation: ComparisonRecord[];
}

export interface UseModelEvaluationOptions {
  /** Filter stations by name (case-insensitive substring) */
  stationSearch?: string;
  /** Sort station table: 'mae' | 'rmse' | 'bias' | 'best' | 'worst' */
  stationSort?: 'mae' | 'rmse' | 'bias' | 'best' | 'worst';
  /** Selected station for comparison chart */
  selectedStationId?: string | null;
  /** Max comparison points to aggregate by hour (to keep chart fast) */
  comparisonSampleCap?: number;
}

export function useModelEvaluation(
  options: UseModelEvaluationOptions = {}
): UseModelEvaluationResult {
  const {
    stationSearch = '',
    stationSort = 'mae',
    selectedStationId = null,
    comparisonSampleCap = 5000,
  } = options;

  const [data, setData] = useState<ModelEvaluationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useMemo(() => async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await loadModelEvaluation();
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Model değerlendirme verisi yüklenemedi');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredStationMetrics = useMemo(() => {
    if (!data?.stationMetrics) return [];
    let list = [...data.stationMetrics];
    if (stationSearch.trim()) {
      const q = stationSearch.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.stationName.toLowerCase().includes(q) ||
          s.stationId.toLowerCase().includes(q)
      );
    }
    if (stationSort === 'mae') list.sort((a, b) => a.mae - b.mae);
    else if (stationSort === 'rmse') list.sort((a, b) => a.rmse - b.rmse);
    else if (stationSort === 'bias') list.sort((a, b) => Math.abs(a.errorBias) - Math.abs(b.errorBias));
    else if (stationSort === 'best') list.sort((a, b) => a.mae - b.mae);
    else if (stationSort === 'worst') list.sort((a, b) => b.mae - a.mae);
    return list;
  }, [data?.stationMetrics, stationSearch, stationSort]);

  const hourMetricsForChart = useMemo(() => {
    return data?.hourMetrics ?? [];
  }, [data?.hourMetrics]);

  const comparisonByHour = useMemo(() => {
    const series = data?.comparisonSeries ?? [];
    const toAggregate = series.length > comparisonSampleCap
      ? [...series].sort(() => Math.random() - 0.5).slice(0, comparisonSampleCap)
      : series;
    const byHour: Record<number, { actual: number; predicted: number; n: number }> = {};
    for (let h = 0; h < 24; h++) byHour[h] = { actual: 0, predicted: 0, n: 0 };
    for (const r of toAggregate) {
      const h = r.hour;
      byHour[h].actual += r.actualPassengerCount;
      byHour[h].predicted += r.predictedPassengerCount;
      byHour[h].n += 1;
    }
    return Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      actual: byHour[h].n ? Math.round(byHour[h].actual / byHour[h].n) : 0,
      predicted: byHour[h].n ? Math.round(byHour[h].predicted / byHour[h].n) : 0,
    }));
  }, [data?.comparisonSeries, comparisonSampleCap]);

  const comparisonForStation = useMemo(() => {
    if (!data?.comparisonSeries || !selectedStationId) return [];
    return data.comparisonSeries.filter((r) => r.stationId === selectedStationId);
  }, [data?.comparisonSeries, selectedStationId]);

  return {
    data,
    loading,
    error,
    refetch: load,
    filteredStationMetrics,
    hourMetricsForChart,
    comparisonByHour,
    comparisonForStation,
  };
}
