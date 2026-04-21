import type { ModelEvaluationPayload } from '@/types';
import { MODEL_EVALUATION_URL } from '@/constants/data';
import { isApiMode } from '@/services/api/client';
import { getModelEvaluation } from '@/services/api/evaluation';

function isModelEvaluationPayload(raw: unknown): raw is ModelEvaluationPayload {
  if (raw == null || typeof raw !== 'object') return false;
  const o = raw as Record<string, unknown>;
  if (o.summary == null || typeof o.summary !== 'object') return false;
  const s = o.summary as Record<string, unknown>;
  return (
    typeof s.mae === 'number' &&
    typeof s.rmse === 'number' &&
    typeof s.validationSize === 'number' &&
    Array.isArray(o.stationMetrics) &&
    Array.isArray(o.hourMetrics) &&
    Array.isArray(o.comparisonSeries) &&
    Array.isArray(o.topErrors)
  );
}

/**
 * Load model evaluation from API (when VITE_API_URL is set) or static JSON.
 * Returns null if missing or invalid.
 */
export async function loadModelEvaluation(
  url: string = MODEL_EVALUATION_URL
): Promise<ModelEvaluationPayload | null> {
  if (isApiMode()) {
    try {
      const data = await getModelEvaluation();
      return data && isModelEvaluationPayload(data) ? data : null;
    } catch {
      return null;
    }
  }
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Model değerlendirme verisi yüklenemedi: ${res.status} ${res.statusText}`);
  }
  const raw = (await res.json()) as unknown;
  if (!isModelEvaluationPayload(raw)) return null;
  return raw;
}
