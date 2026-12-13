# TrafficMind ML

Phase 2 starts here. Nothing in this folder has been trained yet.

## Datasets (not included, download them yourself)
Place the raw files **unchanged** in:
- `data/raw/metr-la/` — `metr-la.h5` plus `graph_sensor_locations.csv` and `adj_mx.pkl`
- `data/raw/pems-bay/` — `pems-bay.h5` plus its sensor locations and adjacency files

These are the standard benchmark files released with the DCRNN paper. Sensor coordinates come from the
locations CSV. The adjacency matrix describes graph relationships and is **not** geographic data.

## Setup (macOS)
```bash
cd ml
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pip install torch            # Apple Silicon: MPS backend is included
pytest
```

## Conventions
- Chronological 70/10/20 split. Scaler fitted on train only.
- `0.0` speed = missing in METR-LA; always evaluate with masks (`src/evaluation/metrics.py`).
- Compare every model against the persistence baseline at 15, 30 and 60 minutes.
