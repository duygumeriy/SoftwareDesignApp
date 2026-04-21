"""
Load and preprocess normalized passenger data.
Output: DataFrame with date, stationId, stationName, hour, passengerCount, and datetime for ordering.
"""
import pandas as pd
from pathlib import Path

from ml.utils import get_data_path


def load_passenger_data(path: Path | None = None) -> pd.DataFrame:
    """Load passenger data from CSV or JSON. Prefer CSV for large files."""
    p = path or get_data_path()
    if p.suffix.lower() == ".csv":
        df = pd.read_csv(p, dtype={"stationId": str, "stationName": str})
    else:
        df = pd.read_json(p, dtype={"stationId": str, "stationName": str})
    df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
    df["hour"] = df["hour"].astype(int).clip(0, 23)
    df["passengerCount"] = pd.to_numeric(df["passengerCount"], errors="coerce").fillna(0).astype(int)
    df = df.sort_values(["stationId", "date", "hour"]).reset_index(drop=True)
    return df


def get_station_names(df: pd.DataFrame) -> pd.DataFrame:
    """Unique stations (stationId, stationName)."""
    return df[["stationId", "stationName"]].drop_duplicates("stationId").sort_values("stationId")
