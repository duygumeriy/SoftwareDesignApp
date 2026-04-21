export interface User {
  id: string;
  email: string;
  role: 'user' | 'admin';
  name: string;
}

export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  densityLevel: DensityLevel;
  lineId: string;
  lastUpdated: Date;
}

export interface TramwayLine {
  id: string;
  name: string;
  color: string;
  stations: Station[];
}

export interface DensityReport {
  id: string;
  stationId: string;
  userId: string;
  densityLevel: DensityLevel;
  timestamp: Date;
  comment?: string;
}

export interface SurveyResponse {
  id: string;
  userId: string;
  satisfaction: number;
  problems: string[];
  suggestions: string;
  timestamp: Date;
}

export type DensityLevel = 1 | 2 | 3 | 4 | 5;

export interface DensityData {
  hour: number;
  density: number;
  line: string;
}

/** Kayseri raylı sistem — saat bazlı yolcu kaydı (Excel / API uyumlu) */
export interface HourlyPassengerRecord {
  date: string; // YYYY-MM-DD
  stationId: string;
  stationName: string;
  hour: number; // 0–23
  passengerCount: number;
}

/** Durak özeti — analiz ve sıralama için */
export interface StationSummary {
  stationId: string;
  stationName: string;
  totalPassengers: number;
  avgPassengersPerHour: number;
  peakHour: number;
  peakHourCount: number;
}

/** Saatlik toplam (tüm duraklar veya tek durak) — grafik için */
export interface HourlyAggregate {
  hour: number;
  label: string; // "08:00"
  passengerCount: number;
  stationId?: string;
}

/** ML tahmin kaydı — frontend'de kullanılan format */
export interface ForecastRecord {
  date: string;
  stationId: string;
  stationName: string;
  hour: number;
  predictedPassengerCount: number;
}

/** Tahmin JSON yanıtı (public/data/passenger-predictions.json) */
export interface ForecastResponse {
  metadata: {
    modelType: string;
    generatedAt: string;
    forecastStartDate: string;
    forecastEndDate: string;
  };
  predictions: ForecastRecord[];
}

// --- Model evaluation & reliability (public/data/model-evaluation.json) ---

export type ReliabilityLevel = 'yüksek güven' | 'orta güven' | 'düşük güven' | 'veri yok';

export interface ModelEvaluationSummary {
  modelType: string;
  generatedAt: string;
  trainSize: number;
  validationSize: number;
  mae: number;
  rmse: number;
  mape?: number | null;
  r2?: number | null;
  peakHourDefinition?: string;
  notes?: string;
}

export interface StationEvaluationMetric {
  stationId: string;
  stationName: string;
  sampleCount: number;
  mae: number;
  rmse: number;
  mape?: number | null;
  meanActual: number;
  meanPredicted: number;
  errorBias: number;
  reliabilityLabel: ReliabilityLevel | string;
}

export interface HourEvaluationMetric {
  hour: number;
  sampleCount: number;
  mae: number;
  rmse: number;
  meanActual: number;
  meanPredicted: number;
  errorBias: number;
  reliabilityLabel: ReliabilityLevel | string;
}

export interface PeakHourEvaluationMetric {
  peakHourDefinition: string;
  peak: { sampleCount: number; mae: number; rmse: number; meanActual: number; meanPredicted: number };
  offPeak: { sampleCount: number; mae: number; rmse: number; meanActual: number; meanPredicted: number };
  peakHarderThanOffPeak: boolean | null;
}

export interface ComparisonRecord {
  date: string;
  stationId: string;
  stationName: string;
  hour: number;
  actualPassengerCount: number;
  predictedPassengerCount: number;
  absoluteError: number;
}

export interface TopErrorRecord {
  stationId: string;
  stationName: string;
  date: string;
  hour: number;
  actual: number;
  predicted: number;
  absoluteError: number;
  percentageError?: number | null;
}

export interface ModelEvaluationPayload {
  summary: ModelEvaluationSummary;
  stationMetrics: StationEvaluationMetric[];
  hourMetrics: HourEvaluationMetric[];
  peakHourMetrics: PeakHourEvaluationMetric;
  comparisonSeries: ComparisonRecord[];
  topErrors: TopErrorRecord[];
  bestStations: StationEvaluationMetric[];
  worstStations: StationEvaluationMetric[];
  bestHours: HourEvaluationMetric[];
  worstHours: HourEvaluationMetric[];
}