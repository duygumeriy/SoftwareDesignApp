import type {
  ModelEvaluationPayload,
  ModelEvaluationSummary,
  StationEvaluationMetric,
  HourEvaluationMetric,
  TopErrorRecord,
  ComparisonRecord,
} from '@/types';
import { apiGet, getApiBase } from './client';

/** Full model evaluation payload */
export async function getModelEvaluation(): Promise<ModelEvaluationPayload | null> {
  const base = getApiBase();
  if (!base) return null; // caller will use static file
  try {
    const data = await apiGet<ModelEvaluationPayload>('/api/model-evaluation');
    return data;
  } catch {
    return null;
  }
}

export async function getEvaluationSummary(): Promise<ModelEvaluationSummary | null> {
  return apiGet<ModelEvaluationSummary | null>('/api/model-evaluation/summary').catch(() => null);
}

export async function getEvaluationStationMetrics(): Promise<StationEvaluationMetric[]> {
  return apiGet<StationEvaluationMetric[]>('/api/model-evaluation/stations').catch(() => []);
}

export async function getEvaluationHourMetrics(): Promise<HourEvaluationMetric[]> {
  return apiGet<HourEvaluationMetric[]>('/api/model-evaluation/hours').catch(() => []);
}

export async function getEvaluationTopErrors(limit?: number): Promise<TopErrorRecord[]> {
  return apiGet<TopErrorRecord[]>('/api/model-evaluation/top-errors', limit != null ? { limit: String(limit) } : undefined).catch(() => []);
}

export async function getEvaluationComparison(stationId?: string | null, limit?: number): Promise<ComparisonRecord[]> {
  const params: Record<string, string> = {};
  if (stationId) params.stationId = stationId;
  if (limit != null) params.limit = String(limit);
  return apiGet<ComparisonRecord[]>('/api/model-evaluation/comparison', Object.keys(params).length ? params : undefined).catch(() => []);
}
