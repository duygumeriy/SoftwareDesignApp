"""
Shared paths and I/O for the ML pipeline.
Run scripts from project root: python ml/train_model.py
"""
import os
from pathlib import Path

# Project root (parent of ml/)
ML_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = ML_DIR.parent

# Data inputs (normalized passenger records)
DATA_DIR = PROJECT_ROOT / "src" / "data"
PUBLIC_DATA = PROJECT_ROOT / "public" / "data"
CSV_PATH = DATA_DIR / "passenger-data.csv"
JSON_PATH = DATA_DIR / "passenger-data.json"

# Outputs
MODELS_DIR = ML_DIR / "models"
OUTPUTS_DIR = ML_DIR / "outputs"
PREDICTIONS_PATH = PUBLIC_DATA / "passenger-predictions.json"
EVALUATION_PATH = OUTPUTS_DIR / "evaluation.json"
# Frontend evaluation (written by train_model from ml/outputs)
# PUBLIC_DATA is already defined above

# Model artifact name
MODEL_FILENAME = "passenger_forecast_model.joblib"
ENCODER_FILENAME = "station_encoder.joblib"


def ensure_dirs():
    """Create output directories if they don't exist."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)


def get_data_path():
    """Return path to passenger data; prefer CSV for speed."""
    if CSV_PATH.exists():
        return CSV_PATH
    if JSON_PATH.exists():
        return JSON_PATH
    raise FileNotFoundError(
        f"No passenger data found. Place passenger-data.csv or passenger-data.json in {DATA_DIR}"
    )
