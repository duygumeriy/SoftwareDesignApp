"""
Train a regression model for hourly passenger forecasting.
Time-based train/validation split. Saves model and full evaluation outputs.
Usage: python ml/train_model.py [--data path]
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

from ml.utils import (
    MODELS_DIR,
    OUTPUTS_DIR,
    EVALUATION_PATH,
    MODEL_FILENAME,
    ENCODER_FILENAME,
    PUBLIC_DATA,
    ensure_dirs,
    get_data_path,
)
from ml.preprocess import load_passenger_data
from ml.features import build_features
from ml.evaluation_metrics import (
    compute_overall_metrics,
    compute_station_metrics,
    compute_hour_metrics,
    compute_peak_metrics,
    compute_comparison_series,
    compute_top_errors,
    build_frontend_evaluation_payload,
)


def time_split(df: pd.DataFrame, val_ratio: float = 0.15) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Split by time: last val_ratio of unique (date) for validation."""
    df = df.sort_values(["date", "stationId", "hour"]).reset_index(drop=True)
    dates = df["date"].unique()
    n_val = max(1, int(len(dates) * val_ratio))
    val_dates = set(dates[-n_val:])
    train_df = df[~df["date"].isin(val_dates)]
    val_df = df[df["date"].isin(val_dates)]
    return train_df, val_df


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=None, help="Path to passenger CSV/JSON")
    parser.add_argument("--val-ratio", type=float, default=0.15, help="Validation date ratio")
    args = parser.parse_args()

    ensure_dirs()
    path = args.data or get_data_path()
    print(f"Loading data from {path}...")
    df = load_passenger_data(path)
    print(f"Rows: {len(df)}, stations: {df['stationId'].nunique()}, date range: {df['date'].min()} to {df['date'].max()}")

    train_df, val_df = time_split(df, args.val_ratio)
    print(f"Train: {len(train_df)} rows, Val: {len(val_df)} rows")

    # Sort validation like build_features does so row order matches X_val / pred_val
    val_df_sorted = val_df.sort_values(["stationId", "date", "hour"]).reset_index(drop=True)

    X_train, encoder = build_features(train_df, fit_encoder=True)
    y_train = train_df["passengerCount"].values

    X_val, _ = build_features(val_df_sorted, station_encoder=encoder, fit_encoder=False)
    y_val = val_df_sorted["passengerCount"].values

    # Fill any remaining NaN (e.g. in val if encoder sees new station)
    X_train = X_train.fillna(0)
    X_val = X_val.fillna(0)

    print("Training RandomForestRegressor...")
    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=12,
        min_samples_leaf=5,
        n_jobs=-1,
        random_state=42,
    )
    model.fit(X_train, y_train)

    pred_val = model.predict(X_val)
    pred_val = np.maximum(0, pred_val)

    overall = compute_overall_metrics(
        y_val, pred_val,
        train_size=len(y_train),
        model_type="RandomForestRegressor",
    )
    print(f"Validation MAE: {overall['mae']:.2f}")
    print(f"Validation RMSE: {overall['rmse']:.2f}")

    station_metrics = compute_station_metrics(val_df_sorted, y_val, pred_val)
    hour_metrics = compute_hour_metrics(val_df_sorted, y_val, pred_val)
    peak_metrics = compute_peak_metrics(val_df_sorted, y_val, pred_val)
    comparison_series = compute_comparison_series(val_df_sorted, y_val, pred_val)
    top_errors = compute_top_errors(val_df_sorted, y_val, pred_val, top_n=50)

    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. evaluation.json (rich summary)
    with open(EVALUATION_PATH, "w", encoding="utf-8") as f:
        json.dump(overall, f, indent=2, ensure_ascii=False)
    print(f"Saved evaluation to {EVALUATION_PATH}")

    # 2. station-metrics.json
    station_path = OUTPUTS_DIR / "station-metrics.json"
    with open(station_path, "w", encoding="utf-8") as f:
        json.dump(station_metrics, f, indent=2, ensure_ascii=False)
    print(f"Saved {station_path}")

    # 3. hour-metrics.json
    hour_path = OUTPUTS_DIR / "hour-metrics.json"
    with open(hour_path, "w", encoding="utf-8") as f:
        json.dump(hour_metrics, f, indent=2, ensure_ascii=False)
    print(f"Saved {hour_path}")

    # 4. peak-hour-metrics.json
    peak_path = OUTPUTS_DIR / "peak-hour-metrics.json"
    with open(peak_path, "w", encoding="utf-8") as f:
        json.dump(peak_metrics, f, indent=2, ensure_ascii=False)
    print(f"Saved {peak_path}")

    # 5. comparison-series.json (can be large; frontend may sample)
    comparison_path = OUTPUTS_DIR / "comparison-series.json"
    with open(comparison_path, "w", encoding="utf-8") as f:
        json.dump(comparison_series, f, indent=2, ensure_ascii=False)
    print(f"Saved {comparison_path}")

    # 6. top-errors.json
    errors_path = OUTPUTS_DIR / "top-errors.json"
    with open(errors_path, "w", encoding="utf-8") as f:
        json.dump(top_errors, f, indent=2, ensure_ascii=False)
    print(f"Saved {errors_path}")

    # 7. public/data/model-evaluation.json (frontend)
    frontend_payload = build_frontend_evaluation_payload(
        overall, station_metrics, hour_metrics, peak_metrics,
        comparison_series, top_errors,
    )
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    model_eval_path = PUBLIC_DATA / "model-evaluation.json"
    with open(model_eval_path, "w", encoding="utf-8") as f:
        json.dump(frontend_payload, f, indent=2, ensure_ascii=False)
    print(f"Saved frontend evaluation to {model_eval_path}")

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODELS_DIR / MODEL_FILENAME)
    joblib.dump(encoder, MODELS_DIR / ENCODER_FILENAME)
    print(f"Saved model to {MODELS_DIR / MODEL_FILENAME}")


if __name__ == "__main__":
    main()
