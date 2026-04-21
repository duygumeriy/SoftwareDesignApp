"""
Deterministic feature engineering for hourly passenger prediction.
All features are derived from available history only (no future leakage).
"""
import numpy as np
import pandas as pd
from sklearn.preprocessing import LabelEncoder


def _datetime_features(df: pd.DataFrame) -> pd.DataFrame:
    """Time-based features from date and hour."""
    out = df.copy()
    if "date" in out.columns and "hour" in out.columns:
        dt = pd.to_datetime(out["date"].astype(str) + " " + out["hour"].astype(str) + ":00:00")
        out["day_of_week"] = dt.dt.dayofweek  # 0=Mon
        out["month"] = dt.dt.month
        out["weekend"] = (dt.dt.dayofweek >= 5).astype(int)
    return out


def build_features(
    df: pd.DataFrame,
    station_encoder: LabelEncoder | None = None,
    fit_encoder: bool = True,
) -> tuple[pd.DataFrame, LabelEncoder]:
    """
    Build feature matrix from historical passenger DataFrame.
    df must have: date, stationId, stationName, hour, passengerCount.
    Sorted by (stationId, date, hour) for correct lags.
    """
    df = df.sort_values(["stationId", "date", "hour"]).reset_index(drop=True)
    out = _datetime_features(df)

    # Station encoding
    if station_encoder is None:
        station_encoder = LabelEncoder()
        if fit_encoder:
            station_encoder.fit(df["stationId"].astype(str))
    out["station_encoded"] = station_encoder.transform(df["stationId"].astype(str))

    # passengerCount for lags
    passenger = df["passengerCount"].values if "passengerCount" in df.columns else out["passengerCount"].values
    out = out.assign(passengerCount_orig=passenger)

    # Lags (per station): previous row, 24h ago, 168h (1 week) ago
    out["lag_1"] = out.groupby("stationId")["passengerCount_orig"].shift(1)
    out["lag_24"] = out.groupby("stationId")["passengerCount_orig"].shift(24)
    out["lag_168"] = out.groupby("stationId")["passengerCount_orig"].shift(168)

    # Rolling means (per station): last 24h and last 168h
    out["rolling_mean_24"] = out.groupby("stationId")["passengerCount_orig"].transform(
        lambda x: x.shift(1).rolling(24, min_periods=1).mean()
    )
    out["rolling_mean_168"] = out.groupby("stationId")["passengerCount_orig"].transform(
        lambda x: x.shift(1).rolling(168, min_periods=1).mean()
    )
    out["same_hour_prev_day"] = out["lag_24"]

    feature_cols = [
        "hour", "day_of_week", "month", "weekend", "station_encoded",
        "lag_1", "lag_24", "lag_168",
        "rolling_mean_24", "rolling_mean_168", "same_hour_prev_day",
    ]
    global_mean = float(out["passengerCount_orig"].mean())
    for c in ["lag_1", "lag_24", "lag_168", "rolling_mean_24", "rolling_mean_168", "same_hour_prev_day"]:
        out[c] = out[c].fillna(global_mean)

    X = out[feature_cols].copy()
    return X, station_encoder


def build_future_features(
    future_df: pd.DataFrame,
    history_df: pd.DataFrame,
    station_encoder: LabelEncoder,
) -> pd.DataFrame:
    """
    Build features for future (date, hour, station) rows using only history_df.
    future_df: date, stationId, stationName, hour.
    history_df: date, stationId, stationName, hour, passengerCount (sorted).
    """
    history_df = history_df.sort_values(["stationId", "date", "hour"]).reset_index(drop=True)
    # Index by (stationId, date, hour) for fast lookup
    hist_lookup = history_df.set_index(["stationId", "date", "hour"])["passengerCount"].to_dict()
    global_mean = float(history_df["passengerCount"].mean())
    station_means = history_df.groupby("stationId")["passengerCount"].mean().to_dict()

    future = _datetime_features(future_df.copy())
    future["station_encoded"] = station_encoder.transform(future["stationId"].astype(str))

    def lookup(sid: str, d: str, h: int) -> float:
        return hist_lookup.get((sid, d, h), global_mean)

    # Last 168 values per station for rolling (we use tail mean as proxy for future)
    last_168 = history_df.groupby("stationId").tail(168).groupby("stationId")["passengerCount"].mean().to_dict()
    last_24 = history_df.groupby("stationId").tail(24).groupby("stationId")["passengerCount"].mean().to_dict()

    lag_1_list = []
    lag_24_list = []
    lag_168_list = []
    roll_24_list = []
    roll_168_list = []

    dates = pd.to_datetime(future_df["date"].astype(str))
    for i, row in future_df.iterrows():
        sid = str(row["stationId"])
        d = row["date"] if isinstance(row["date"], str) else str(row["date"])[:10]
        h = int(row["hour"])
        dt = pd.Timestamp(d)
        d_prev = (dt - pd.Timedelta(days=1)).strftime("%Y-%m-%d")
        d_week_ago = (dt - pd.Timedelta(days=7)).strftime("%Y-%m-%d")
        # Previous hour (same day or previous day 23)
        if h > 0:
            lag_1_list.append(lookup(sid, d, h - 1))
        else:
            lag_1_list.append(lookup(sid, d_prev, 23))
        lag_24_list.append(lookup(sid, d_prev, h))
        lag_168_list.append(lookup(sid, d_week_ago, h))
        roll_24_list.append(last_24.get(sid, global_mean))
        roll_168_list.append(last_168.get(sid, global_mean))

    future["lag_1"] = lag_1_list
    future["lag_24"] = lag_24_list
    future["lag_168"] = lag_168_list
    future["rolling_mean_24"] = roll_24_list
    future["rolling_mean_168"] = roll_168_list
    future["same_hour_prev_day"] = lag_24_list

    feature_cols = [
        "hour", "day_of_week", "month", "weekend", "station_encoded",
        "lag_1", "lag_24", "lag_168",
        "rolling_mean_24", "rolling_mean_168", "same_hour_prev_day",
    ]
    return future[feature_cols].copy()
