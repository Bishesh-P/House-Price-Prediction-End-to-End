import json
import pickle
import numpy as np
from pathlib import Path

APP_DIR = Path(__file__).parent

with open(APP_DIR / "model.pkl", "rb") as f:
    model = pickle.load(f)

with open(APP_DIR / "columns.json", "r") as f:
    columns = json.load(f)

# first 3 columns are always total_sqft, bath, BHK — rest are locations
LOCATION_COLUMNS = columns[3:]


def get_locations() -> list[str]:
    return sorted(LOCATION_COLUMNS)


def predict_price(location: str, bhk: int, bath: int, total_sqft: float) -> float:
    x = np.zeros(len(columns))
    x[columns.index("total_sqft")] = total_sqft
    x[columns.index("bath")] = bath
    x[columns.index("BHK")] = bhk

    if location in columns:
        x[columns.index(location)] = 1
    # else: falls into implicit "other" category — all location cols stay 0

    prediction = model.predict([x])[0]
    return round(float(prediction), 2)