from datetime import timedelta

from fastapi import APIRouter, HTTPException

from app.schemas.prediction import (STEP_MINUTES, ModelInfo, PredictedPoint, PredictRequest, PredictResponse)
from app.services import registry

router = APIRouter()


@router.get("/health")
def health():
    return {"status": "ok", "models_loaded": len(registry.list_models())}


@router.get("/models", response_model=list[ModelInfo])
def models():
    return [ModelInfo(id=m.id, name=m.name, version=m.version, status="available") for m in registry.list_models()]


@router.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    model = registry.get_model(req.model_id)
    if model is None:
        raise HTTPException(status_code=404, detail=f"Model '{req.model_id}' is not available")
    steps = req.horizon_minutes // STEP_MINUTES
    speeds = model.predict([r.speed for r in req.history], steps)
    last = req.history[-1].timestamp
    points = [PredictedPoint(timestamp=last + timedelta(minutes=STEP_MINUTES * (i + 1)), speed=round(s, 2))
              for i, s in enumerate(speeds)]
    return PredictResponse(sensor_id=req.sensor_id, model_id=model.id, model_version=model.version,
                           horizon_minutes=req.horizon_minutes, predictions=points,
                           metadata={"dataset": req.dataset, "history_points": len(req.history), "steps": steps})
