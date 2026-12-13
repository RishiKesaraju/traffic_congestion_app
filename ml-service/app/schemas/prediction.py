from datetime import datetime
from pydantic import BaseModel, Field, field_validator

ALLOWED_HORIZONS = (15, 30, 60)
STEP_MINUTES = 5


class Reading(BaseModel):
    timestamp: datetime
    speed: float = Field(ge=0, le=150, description="mph")


class PredictRequest(BaseModel):
    dataset: str = Field(description="METR-LA or PEMS-BAY")
    sensor_id: str
    model_id: str = "persistence"
    horizon_minutes: int = 60
    history: list[Reading] = Field(min_length=1, description="Most recent readings, oldest first, 5-minute spacing")

    @field_validator("horizon_minutes")
    @classmethod
    def horizon_ok(cls, v: int) -> int:
        if v not in ALLOWED_HORIZONS:
            raise ValueError(f"horizon_minutes must be one of {ALLOWED_HORIZONS}")
        return v


class PredictedPoint(BaseModel):
    timestamp: datetime
    speed: float


class PredictResponse(BaseModel):
    sensor_id: str
    model_id: str
    model_version: str
    horizon_minutes: int
    predictions: list[PredictedPoint]
    metadata: dict


class ModelInfo(BaseModel):
    id: str
    name: str
    version: str
    status: str
