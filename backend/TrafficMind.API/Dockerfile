FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY Directory.Build.props ./
COPY TrafficMind.Domain/*.csproj TrafficMind.Domain/
COPY TrafficMind.Application/*.csproj TrafficMind.Application/
COPY TrafficMind.Infrastructure/*.csproj TrafficMind.Infrastructure/
COPY TrafficMind.API/*.csproj TrafficMind.API/
RUN dotnet restore TrafficMind.API/TrafficMind.API.csproj
COPY . .
RUN dotnet publish TrafficMind.API/TrafficMind.API.csproj -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY --from=build /out .
EXPOSE 8080
ENTRYPOINT ["dotnet", "TrafficMind.API.dll"]
