/**
 * Data source configuration for passenger analytics.
 * Change this to switch between local JSON, CSV, or future API.
 */
export const PASSENGER_DATA_URL = '/data/passenger-data.json';

/** Tahmin verisi (ML pipeline çıktısı) */
export const PREDICTIONS_DATA_URL = '/data/passenger-predictions.json';

/** Model değerlendirme (train_model sonrası public/data/model-evaluation.json) */
export const MODEL_EVALUATION_URL = '/data/model-evaluation.json';
