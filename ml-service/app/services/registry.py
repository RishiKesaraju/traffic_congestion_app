"""Model registry. Phase 1 ships only the persistence baseline.

Trained PyTorch models (LSTM, GRU, STGCN, DCRNN, TrafficMind-STGNN) register themselves here in
Phase 4 once checkpoints exist. A model is anything with `.predict(history, steps) -> list[float]`.
"""
from typing import Protocol


class Predictor(Protocol):
    id: str
    name: str
    version: str

    def predict(self, history: list[float], steps: int) -> list[float]: ...


class PersistenceBaseline:
    id = "persistence"
    name = "Persistence baseline"
    version = "1.0.0"

    def predict(self, history: list[float], steps: int) -> list[float]:
        return [history[-1]] * steps


_MODELS: dict[str, Predictor] = {m.id: m for m in [PersistenceBaseline()]}


def get_model(model_id: str) -> Predictor | None:
    return _MODELS.get(model_id)


def list_models() -> list[Predictor]:
    return list(_MODELS.values())
