"""
Evaluation metrics and reliability layer for passenger forecast model.
Produces: overall metrics, station-level, hour-level, peak vs off-peak,
comparison series, top errors. Used by train_model.py after validation.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# --- Reliability label thresholds (documented for reproducibility) ---
# relative_mae = MAE / mean_actual when mean_actual > MIN_MEAN_FOR_RELATIVE
MIN_MEAN_FOR_RELATIVE = 20.0  # below this we don't use relative error for label
REL_HIGH_TRUST = 0.15   # relative_mae <= 0.15 -> yüksek güven
REL_MID_TRUST = 0.35    # 0.15 < relative_mae <= 0.35 -> orta güven; above -> düşük güven

# Peak hours: morning and evening commute (deterministic rule)
PEAK_HOURS = {7, 8, 9, 17, 18, 19}

# MAPE: only where actual > MAPE_MIN_DENOMINATOR to avoid explosion
MAPE_MIN_DENOMINATOR = 1.0


def _safe_mape(actual: np.ndarray, predicted: np.ndarray) -> float | None:
    """Mean Absolute Percentage Error; None if denominator too small everywhere."""
    mask = actual >= MAPE_MIN_DENOMINATOR
    if not np.any(mask):
        return None
    pct = np.abs(actual[mask] - predicted[mask]) / actual[mask]
    return float(np.mean(pct) * 100.0)


def _reliability_label(mae: float, mean_actual: float) -> str:
    if mean_actual < MIN_MEAN_FOR_RELATIVE:
        # Low volume: use absolute MAE heuristic
        if mae <= 15:
            return "yüksek güven"
        if mae <= 40:
            return "orta güven"
        return "düşük güven"
    rel = mae / mean_actual
    if rel <= REL_HIGH_TRUST:
        return "yüksek güven"
    if rel <= REL_MID_TRUST:
        return "orta güven"
    return "düşük güven"


def compute_overall_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    train_size: int,
    model_type: str = "RandomForestRegressor",
) -> dict:
    """Overall evaluation summary for evaluation.json."""
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    mape = _safe_mape(y_true, y_pred)
    r2 = float(r2_score(y_true, y_pred)) if len(y_true) > 1 else None
    from datetime import datetime, timezone
    return {
        "modelType": model_type,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "trainSize": train_size,
        "validationSize": int(len(y_true)),
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "mape": round(mape, 4) if mape is not None else None,
        "r2": round(r2, 4) if r2 is not None else None,
        "peakHourDefinition": "Peak hours: 07:00–09:00 and 17:00–19:00 (commute windows)",
        "notes": "Validation uses time-based split; no future leakage. MAPE omitted when actuals near zero.",
    }


def compute_station_metrics(
    val_df: pd.DataFrame,
    y_true: np.ndarray,
    y_pred: np.ndarray,
) -> list[dict]:
    """Per-station metrics for station-metrics.json."""
    val_df = val_df.copy()
    val_df["_actual"] = y_true
    val_df["_pred"] = y_pred
    val_df["_ae"] = np.abs(y_true - y_pred)

    rows = []
    for station_id, grp in val_df.groupby("stationId", sort=True):
        actual = grp["_actual"].values
        pred = grp["_pred"].values
        n = len(actual)
        mae = float(np.mean(grp["_ae"]))
        rmse = float(np.sqrt(np.mean((actual - pred) ** 2)))
        mean_actual = float(np.mean(actual))
        mean_pred = float(np.mean(pred))
        error_bias = float(mean_pred - mean_actual)
        mape = _safe_mape(actual, pred)
        station_name = grp["stationName"].iloc[0] if "stationName" in grp.columns else str(station_id)
        label = _reliability_label(mae, mean_actual)
        rows.append({
            "stationId": str(station_id),
            "stationName": str(station_name),
            "sampleCount": int(n),
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "mape": round(mape, 4) if mape is not None else None,
            "meanActual": round(mean_actual, 4),
            "meanPredicted": round(mean_pred, 4),
            "errorBias": round(error_bias, 4),
            "reliabilityLabel": label,
        })
    return rows


def compute_hour_metrics(
    val_df: pd.DataFrame,
    y_true: np.ndarray,
    y_pred: np.ndarray,
) -> list[dict]:
    """Per-hour (0–23) metrics for hour-metrics.json."""
    val_df = val_df.copy()
    val_df["_actual"] = y_true
    val_df["_pred"] = y_pred
    val_df["_ae"] = np.abs(y_true - y_pred)

    rows = []
    for hour in range(24):
        grp = val_df[val_df["hour"] == hour]
        if len(grp) == 0:
            rows.append({
                "hour": hour,
                "sampleCount": 0,
                "mae": 0.0,
                "rmse": 0.0,
                "meanActual": 0.0,
                "meanPredicted": 0.0,
                "errorBias": 0.0,
                "reliabilityLabel": "veri yok",
            })
            continue
        actual = grp["_actual"].values
        pred = grp["_pred"].values
        n = len(actual)
        mae = float(np.mean(grp["_ae"]))
        rmse = float(np.sqrt(np.mean((actual - pred) ** 2)))
        mean_actual = float(np.mean(actual))
        mean_pred = float(np.mean(pred))
        error_bias = float(mean_pred - mean_actual)
        label = _reliability_label(mae, mean_actual)
        rows.append({
            "hour": hour,
            "sampleCount": int(n),
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "meanActual": round(mean_actual, 4),
            "meanPredicted": round(mean_pred, 4),
            "errorBias": round(error_bias, 4),
            "reliabilityLabel": label,
        })
    return rows


def compute_peak_metrics(
    val_df: pd.DataFrame,
    y_true: np.ndarray,
    y_pred: np.ndarray,
) -> dict:
    """Peak vs off-peak metrics for peak-hour-metrics.json."""
    val_df = val_df.copy()
    val_df["_actual"] = y_true
    val_df["_pred"] = y_pred
    val_df["_ae"] = np.abs(y_true - y_pred)
    val_df["_peak"] = val_df["hour"].isin(PEAK_HOURS)

    out = {
        "peakHourDefinition": "Hours 7, 8, 9, 17, 18, 19 (morning and evening commute)",
        "peak": None,
        "offPeak": None,
        "peakHarderThanOffPeak": None,
    }

    for name, is_peak in [("peak", True), ("offPeak", False)]:
        grp = val_df[val_df["_peak"] == is_peak]
        if len(grp) == 0:
            out[name] = {"sampleCount": 0, "mae": 0.0, "rmse": 0.0, "meanActual": 0.0, "meanPredicted": 0.0}
            continue
        actual = grp["_actual"].values
        pred = grp["_pred"].values
        mae = float(mean_absolute_error(actual, pred))
        rmse = float(np.sqrt(mean_squared_error(actual, pred)))
        out[name] = {
            "sampleCount": int(len(grp)),
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "meanActual": round(float(np.mean(actual)), 4),
            "meanPredicted": round(float(np.mean(pred)), 4),
        }

    if out["peak"] and out["peak"]["sampleCount"] and out["offPeak"] and out["offPeak"]["sampleCount"]:
        out["peakHarderThanOffPeak"] = out["peak"]["mae"] > out["offPeak"]["mae"]
    return out


def compute_comparison_series(
    val_df: pd.DataFrame,
    y_true: np.ndarray,
    y_pred: np.ndarray,
) -> list[dict]:
    """Chart-ready actual vs predicted for comparison-series.json."""
    out = []
    for i in range(len(val_df)):
        row = val_df.iloc[i]
        actual = int(y_true[i])
        pred = int(max(0, round(y_pred[i])))
        ae = abs(actual - pred)
        out.append({
            "date": str(row["date"]),
            "stationId": str(row["stationId"]),
            "stationName": str(row["stationName"]) if "stationName" in row else "",
            "hour": int(row["hour"]),
            "actualPassengerCount": actual,
            "predictedPassengerCount": pred,
            "absoluteError": ae,
        })
    return out


def compute_top_errors(
    val_df: pd.DataFrame,
    y_true: np.ndarray,
    y_pred: np.ndarray,
    top_n: int = 50,
) -> list[dict]:
    """Largest forecast misses for top-errors.json."""
    ae = np.abs(y_true - y_pred)
    order = np.argsort(-ae)[:top_n]
    out = []
    for idx in order:
        row = val_df.iloc[idx]
        actual = int(y_true[idx])
        pred = int(max(0, round(y_pred[idx])))
        abs_err = int(ae[idx])
        pct = (abs_err / actual * 100) if actual >= MAPE_MIN_DENOMINATOR else None
        out.append({
            "stationId": str(row["stationId"]),
            "stationName": str(row["stationName"]) if "stationName" in row else "",
            "date": str(row["date"]),
            "hour": int(row["hour"]),
            "actual": actual,
            "predicted": pred,
            "absoluteError": abs_err,
            "percentageError": round(pct, 2) if pct is not None else None,
        })
    return out


def get_best_worst_stations(station_metrics: list[dict]) -> tuple[list[dict], list[dict]]:
    """Sort by MAE ascending; return best and worst (e.g. top 5 each)."""
    with_mae = [m for m in station_metrics if m.get("sampleCount", 0) >= 10]
    by_mae = sorted(with_mae, key=lambda x: x["mae"])
    best = by_mae[:5] if len(by_mae) >= 5 else by_mae
    worst = by_mae[-5:][::-1] if len(by_mae) >= 5 else by_mae[::-1]
    return best, worst


def get_best_worst_hours(hour_metrics: list[dict]) -> tuple[list[dict], list[dict]]:
    """Best/worst hours by MAE (only hours with enough samples)."""
    with_samples = [h for h in hour_metrics if h.get("sampleCount", 0) >= 50]
    by_mae = sorted(with_samples, key=lambda x: x["mae"])
    best = by_mae[:5] if len(by_mae) >= 5 else by_mae
    worst = by_mae[-5:][::-1] if len(by_mae) >= 5 else by_mae[::-1]
    return best, worst


def build_frontend_evaluation_payload(
    overall: dict,
    station_metrics: list[dict],
    hour_metrics: list[dict],
    peak_metrics: dict,
    comparison_series: list[dict],
    top_errors: list[dict],
) -> dict:
    """Single JSON for frontend: public/data/model-evaluation.json."""
    best_stations, worst_stations = get_best_worst_stations(station_metrics)
    best_hours, worst_hours = get_best_worst_hours(hour_metrics)
    return {
        "summary": overall,
        "stationMetrics": station_metrics,
        "hourMetrics": hour_metrics,
        "peakHourMetrics": peak_metrics,
        "comparisonSeries": comparison_series,
        "topErrors": top_errors,
        "bestStations": best_stations,
        "worstStations": worst_stations,
        "bestHours": best_hours,
        "worstHours": worst_hours,
    }
