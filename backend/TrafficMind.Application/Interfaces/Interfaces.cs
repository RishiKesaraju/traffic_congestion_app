using TrafficMind.Application.Dtos;

namespace TrafficMind.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
}

public interface ITrafficQueries
{
    Task<List<RegionDto>> GetRegionsAsync();
    Task<List<SensorDto>> GetSensorsAsync(string? regionSlug);
    Task<SensorDto?> GetSensorAsync(string externalId);
    Task<List<ModelDto>> GetModelsAsync();
    Task<OverviewDto> GetOverviewAsync();
}

public interface IPredictionService
{
    Task<PredictionDto> CreateAsync(string userId, PredictionRequest request, CancellationToken ct);
    Task<PredictionDto?> GetAsync(Guid id, string userId);
    Task<List<PredictionDto>> HistoryAsync(string userId, int take = 20);
}

/// <summary>Port to the Python inference service.</summary>
public interface IMlServiceClient
{
    Task<MlPredictResult> PredictAsync(string dataset, string sensorId, string modelId, int horizonMinutes,
                                       IReadOnlyList<(DateTime Ts, double Speed)> history, CancellationToken ct);
}
public record MlPredictResult(string ModelVersion, List<(DateTime Ts, double Speed)> Points);
