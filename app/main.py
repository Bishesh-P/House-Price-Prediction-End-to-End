from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from utils import predict_price, get_locations

app = FastAPI(title="House Price Predictor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten in prod
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    location: str
    bhk: int
    bath: int
    total_sqft: float


@app.get("/locations")
def locations():
    return {"locations": get_locations()}


@app.post("/predict")
def predict(req: PredictRequest):
    if req.bhk <= 0 or req.bath <= 0 or req.total_sqft <= 0:
        raise HTTPException(400, "bhk, bath, total_sqft must be positive")
    price = predict_price(req.location, req.bhk, req.bath, req.total_sqft)
    return {"price_lakhs": price}


# serve frontend — mount last, after API routes
from pathlib import Path
static_dir = Path(__file__).parent.parent / "static"
app.mount("/", StaticFiles(directory=str(static_dir), html=True), name="static")