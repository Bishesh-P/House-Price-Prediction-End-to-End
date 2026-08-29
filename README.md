# Bengaluru House Price Predictor

An end-to-end ML project that predicts Bengaluru property prices from location, BHK, bathrooms, and square footage — trained on 13,000+ historical listings, served via a FastAPI backend, and presented through a custom web UI.

---

## 1. Overview

- **Problem**: Estimate a Bengaluru house's price (in Lakhs ₹) from basic listing details.
- **Approach**: Linear Regression trained on cleaned/engineered features from the Bengaluru housing dataset.
- **Delivery**: Model pickled → served through a FastAPI REST API → consumed by a static HTML/CSS/JS frontend.

---

## 2. Dataset

`Bengaluru_House_Data.csv` — 13,320 rows, raw columns:

```
area_type, availability, location, size, society, total_sqft, bath, balcony, price
```

Source: publicly available Bengaluru housing listings dataset.

---

## 3. Model Development (Colab Notebook)

Notebook: `House_Price_Prediction_model.ipynb`

### 3.1 Data Cleaning
- Dropped low-signal columns: `area_type`, `society`, `balcony`, `availability`
- Dropped rows with nulls (`dropna`)

### 3.2 Feature Engineering
- **BHK**: extracted from the `size` column (e.g. `"2 BHK"` → `2`)
- **total_sqft**: originally mixed formats (single values, ranges like `"2100-2850"`, unit conversions). Ranges were averaged; unparseable rows dropped.
- **price_per_sqft**: derived column, used only for outlier detection (not fed to the model)

### 3.3 Location Dimensionality Reduction
- Locations with ≤10 listings grouped into a single `"other"` category, to avoid an explosion of sparse one-hot columns.

### 3.4 Outlier Removal
- Removed listings where `total_sqft / BHK < 300` (unrealistically small per-bedroom area)
- Removed price-per-sqft outliers **per location**, keeping values within one standard deviation of that location's mean
- Removed listings with implausible bathroom counts (e.g. more than `BHK + 2` bathrooms)

### 3.5 Encoding
- One-hot encoded `location` (`pd.get_dummies`), dropping the `"other"` column to avoid the dummy-variable trap

### 3.6 Final Feature Set
```
X = [total_sqft, bath, BHK, location_<loc1>, location_<loc2>, ...]
y = price  (in Lakhs ₹)
```

### 3.7 Model Selection
Compared via `GridSearchCV` (5-fold `ShuffleSplit`):
- **Linear Regression** ✅ selected — best cross-validated score
- Lasso Regression
- Decision Tree Regressor

Final model: `LinearRegression()`, fit on `X_train` (70/30 split, `random_state=42`).

### 3.8 Export Artifacts
Two files exported from the notebook, both required by the API:

| File | What it is |
|---|---|
| `model.pkl` | Pickled trained `LinearRegression` model |
| `columns.json` | Exact training column order — `[total_sqft, bath, BHK, <location columns...>]` — used to rebuild the feature vector correctly at inference time |

```python
# columns.json generator — run after model training/pickling
import json
columns = X.columns.tolist()
with open('columns.json', 'w') as f:
    json.dump(columns, f)
```

> **Why columns.json matters**: at inference time, user input (location name, BHK, etc.) has to be converted into a zero-vector with a `1` placed at the correct one-hot location index, in the *exact* order the model was trained on. Without this file, there's no reliable way to reconstruct that vector.

---

## 4. Tech Stack

| Layer | Choice |
|---|---|
| Model training | scikit-learn 1.6.1, pandas, numpy (Google Colab) |
| Backend API | FastAPI + Uvicorn |
| Model serving | pickle (`model.pkl`) + `columns.json` |
| Frontend | Vanilla HTML / CSS / JS (no framework) |
| Python runtime | 3.12.8 (compiled from source — see Setup notes) |
| Package management | `venv` + `pip` |

---

## 5. Project Structure

```
house-price-app/
├── app/
│   ├── main.py          # FastAPI app — /predict, /locations routes
│   ├── utils.py          # feature vector builder + prediction logic
│   ├── model.pkl          # trained model
│   └── columns.json       # training column order
├── static/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── requirements.txt
└── venv/                  # local virtual environment (not committed)
```
---

### 6.1 Virtual environment
```bash
python3.12 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
```

### 6.2 Install dependencies
`requirements.txt`:
```
fastapi==0.115.6
uvicorn[standard]==0.34.0
scikit-learn==1.6.1
numpy==1.26.4
pandas==2.2.3
pydantic==2.10.4
```

```bash
pip install -r requirements.txt
```

### 6.3 Model files
Place `model.pkl` and `columns.json` (exported from the Colab notebook) into `app/`.

---

## 7. Running Locally

```bash
cd app
python -m uvicorn main:app --reload
```

Open **http://127.0.0.1:8000**

> Use `python -m uvicorn`, not bare `uvicorn` — avoids accidentally running a system-wide uvicorn install instead of the one inside your venv.

---

## 8. API Endpoints

| Method | Route | Body | Response |
|---|---|---|---|
| GET | `/locations` | — | `{ "locations": [...] }` |
| POST | `/predict` | `{ "location": str, "bhk": int, "bath": int, "total_sqft": float }` | `{ "price_lakhs": float }` |

Example:
```bash
curl -X POST http://127.0.0.1:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"location": "1st Phase JP Nagar", "bhk": 2, "bath": 2, "total_sqft": 1000}'
```

---

## 9. Frontend

Custom-designed valuation UI ("Bengaluru Valuations") — navy blueprint-grid hero panel + a cream "valuation ticket" form card, with predictions rendered as a rotated ink-stamp seal. Served directly by FastAPI via `StaticFiles`, same-origin — no separate frontend deployment needed.

---

## 10. Verifying Predictions

Cross-check against known outputs from the training notebook:

| Location | Sqft | Bath | BHK | Expected Price (Lakhs) |
|---|---|---|---|---|
| 1st Phase JP Nagar | 1000 | 2 | 2 | 87.81 |
| 1st Phase JP Nagar | 200 | 3 | 3 | 29.77 |
| Indira Nagar | 5000 | 2 | 2 | 455.62 |
| Indira Nagar | 1500 | 3 | 3 | 204.05 |

If the API returns matching values (small rounding aside), the feature vector construction (`columns.json` + `utils.py`) is correct.

---

## 11. Deployment (Planned)

Not yet deployed. Recommended path:
- **Render** or **Railway** — deploy FastAPI app directly (native Python buildpack or Dockerfile)
- Pin `scikit-learn==1.6.1` in `requirements.txt` to match the training environment exactly — version drift between training and serving is the most common source of silent prediction errors with pickled models
- Optional: containerize with Docker for environment parity across local/staging/prod

---

## 12. Known Issues / Notes

- Model file was originally saved as `price_model.pk1` in the notebook (typo) — renamed to `model.pkl` for the API.
- Locations not present in `columns.json` are treated as unseen and predicted with all location flags at 0 (equivalent to the `"other"` category used in training).
- Linear Regression means predictions can occasionally go negative or unrealistic for extreme/out-of-distribution inputs (e.g. very small sqft with high BHK)   no input sanity bounds currently enforced beyond `>0` checks.

---
