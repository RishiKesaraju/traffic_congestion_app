#!/usr/bin/env bash
# One-time backend setup on macOS/Linux. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

command -v dotnet >/dev/null || { echo "Install the .NET 9 SDK first: https://dotnet.microsoft.com/download"; exit 1; }
command -v docker >/dev/null || { echo "Install Docker Desktop first."; exit 1; }

# 1) .env with random secrets (never committed)
if [ ! -f .env ]; then
  SA="Tm_$(openssl rand -hex 8)_9aA!"
  JWT="$(openssl rand -base64 48 | tr -d '\n')"
  printf "SA_PASSWORD=%s\nJWT_KEY=%s\n" "$SA" "$JWT" > .env
  echo "Created .env with generated secrets."
fi
set -a; source .env; set +a

# 2) Solution file (root, per the blueprint)
if [ ! -f TrafficMind.sln ]; then
  dotnet new sln -n TrafficMind --format sln 2>/dev/null || dotnet new sln -n TrafficMind
  dotnet sln TrafficMind.sln add backend/TrafficMind.Domain backend/TrafficMind.Application \
    backend/TrafficMind.Infrastructure backend/TrafficMind.API backend/TrafficMind.Tests
fi

# 3) Database + ML service containers
docker compose up -d sqlserver ml-service

# 4) API secrets (stored outside the repo by dotnet user-secrets)
dotnet user-secrets --project backend/TrafficMind.API set "Jwt:Key" "$JWT_KEY" >/dev/null
dotnet user-secrets --project backend/TrafficMind.API set "ConnectionStrings:Default" \
  "Server=localhost,1433;Database=TrafficMind;User Id=sa;Password=${SA_PASSWORD};TrustServerCertificate=True" >/dev/null

# 5) First EF Core migration (only if none exists yet)
dotnet tool update --global dotnet-ef >/dev/null 2>&1 || dotnet tool install --global dotnet-ef
export PATH="$PATH:$HOME/.dotnet/tools"
if [ ! -d backend/TrafficMind.Infrastructure/Data/Migrations ]; then
  dotnet ef migrations add InitialCreate \
    --project backend/TrafficMind.Infrastructure --startup-project backend/TrafficMind.API --output-dir Data/Migrations
fi

dotnet build TrafficMind.sln
echo
echo "Done. Start the API:   dotnet run --project backend/TrafficMind.API --launch-profile https"
echo "Start the web app:     cd frontend/trafficmind-web && npm start"
