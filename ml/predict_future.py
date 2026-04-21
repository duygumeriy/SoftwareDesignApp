"""
Generate future hourly passenger predictions and export to public/data/passenger-predictions.json.
Requires a trained model (run train_model.py first).
Usage: python ml/predict_future.py [--days 7] [--data path]
"""
import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from ml.utils import (
    MODELS_DIR,
    PREDICTIONS_PATH,
    MODEL_FILENAME,
    ENCODER_FILENAME,
    ensure_dirs,
    get_data_path,
)
from ml.preprocess import load_passenger_data, get_station_names
from ml.features import build_future_features


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=7, help="Number of days to forecast")
    parser.add_argument("--data", type=Path, default=None, help="Path to passenger CSV/JSON for history")
    args = parser.parse_args()

    ensure_dirs()
    model_path = MODELS_DIR / MODEL_FILENAME
    encoder_path = MODELS_DIR / ENCODER_FILENAME
    if not model_path.exists() or not encoder_path.exists():
        raise FileNotFoundError("Train the model first: python ml/train_model.py")

    model = joblib.load(model_path)
    encoder = joblib.load(encoder_path)

    path = args.data or get_data_path()
    print(f"Loading history from {path}...")
    history_df = load_passenger_data(path)
    stations = get_station_names(history_df)
    last_date = pd.to_datetime(history_df["date"].max())
    start_date = last_date + timedelta(days=1)
    print(f"Last date in history: {last_date.date()}, forecasting from {start_date.date()} for {args.days} days")

    # Build future grid: (date, hour, stationId, stationName)
    future_rows = []
    for d in range(args.days):
        fd = (start_date + timedelta(days=d)).strftime("%Y-%m-%d")
        for _, st in stations.iterrows():
            for hour in range(24):
                future_rows.append({
                    "date": fd,
                    "stationId": st["stationId"],
                    "stationName": st["stationName"],
                    "hour": hour,
                })
    future_df = pd.DataFrame(future_rows)

    # Only predict for stations the encoder knows
    known_stations = set(encoder.classes_)
    future_df = future_df[future_df["stationId"].astype(str).isin(known_stations)]
    if len(future_df) == 0:
        raise ValueError("No future rows: encoder stations do not match data.")

    X_future = build_future_features(future_df, history_df, encoder)
    X_future = X_future.fillna(0)
    pred = model.predict(X_future)
    pred = np.maximum(0, np.round(pred)).astype(int)

    end_date = start_date + timedelta(days=args.days - 1)
    predictions = []
    for j, (_, row) in enumerate(future_df.iterrows()):
        predictions.append({
            "date": row["date"],
            "stationId": str(row["stationId"]),
            "stationName": str(row["stationName"]),
            "hour": int(row["hour"]),
            "predictedPassengerCount": int(pred[j]),
        })

    payload = {
        "metadata": {
            "modelType": "RandomForestRegressor",
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "forecastStartDate": start_date.strftime("%Y-%m-%d"),
            "forecastEndDate": end_date.strftime("%Y-%m-%d"),
        },
        "predictions": predictions,
    }

    PREDICTIONS_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(PREDICTIONS_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    print(f"Saved {len(predictions)} predictions to {PREDICTIONS_PATH}")


if __name__ == "__main__":
    main()
