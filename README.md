# TrafficMind

AI traffic prediction: PyTorch models → FastAPI → ASP.NET Core API → Angular web + .NET MAUI mobile.

## Status
| Part | State |
|---|---|
| Angular web (dashboard, map, predict, analytics, model center, auth) | Built. Compiles. Runs on demo data without a backend |
| ASP.NET Core API (auth, regions, sensors, predictions, models) | Written, **not yet compiled** — first `dotnet build` may show small errors |
| FastAPI ML service (persistence baseline) | Built and tested |
| ML pipeline (windows, split, scaler, masked metrics) | Built and tested. Models and data import are Phase 2–4 |
| .NET MAUI app (login, home, map, predict, settings) | Written, **not yet compiled** |

Demo data is always labelled. Mock sensors are flagged `IsMock`; the real METR-LA / PEMS-BAY import is Phase 2.

## Run it (macOS)
```bash
# Web only (no backend needed, demo data):
cd frontend/trafficmind-web && npm install && npm start      # http://localhost:4200  → "Explore without the backend"

# Full stack:
./scripts/setup-dev.sh                                         # secrets, SQL Server, migration, build
dotnet run --project backend/TrafficMind.API --launch-profile https
cd frontend/trafficmind-web && npm start

# Mobile (after the API runs):
./scripts/setup-mobile.sh
dotnet build mobile/TrafficMind.Mobile -t:Run -f net9.0-ios
```
Visual Studio for Mac no longer exists, so on a Mac use VS Code (C# Dev Kit) or JetBrains Rider for the C# projects.
