/**
 * Server configuration. Data paths can be overridden via env for production/DB migration.
 */
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

export const config = {
  port: Number(process.env.PORT) || 3001,
  /** Directory for passenger and forecast JSON (default: public/data) */
  dataDir: process.env.DATA_DIR || path.join(projectRoot, 'public', 'data'),
  /** Directory for ML outputs (evaluation, etc.) */
  mlOutputsDir: process.env.ML_OUTPUTS_DIR || path.join(projectRoot, 'ml', 'outputs'),
};

export const paths = {
  passengerData: path.join(config.dataDir, 'passenger-data.json'),
  predictions: path.join(config.dataDir, 'passenger-predictions.json'),
  modelEvaluation: path.join(config.dataDir, 'model-evaluation.json'),
  /** Optional: read evaluation from ml/outputs if not copied to public */
  evaluationJson: path.join(config.mlOutputsDir, 'evaluation.json'),
  stationMetrics: path.join(config.mlOutputsDir, 'station-metrics.json'),
  hourMetrics: path.join(config.mlOutputsDir, 'hour-metrics.json'),
  peakHourMetrics: path.join(config.mlOutputsDir, 'peak-hour-metrics.json'),
  comparisonSeries: path.join(config.mlOutputsDir, 'comparison-series.json'),
  topErrors: path.join(config.mlOutputsDir, 'top-errors.json'),
};
