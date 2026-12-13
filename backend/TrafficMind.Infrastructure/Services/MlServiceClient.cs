using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;

namespace TrafficMind.Infrastructure.Services;

/// <summary>Typed HttpClient for the FastAPI service. FastAPI speaks snake_case JSON.</summary>
public class MlServiceClient(HttpClient http) : IMlServiceClient
{
    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public async Task<MlPredictResult> PredictAsync(string dataset, string sensorId, string modelId, int horizonMinutes,
        IReadOnlyList<(DateTime Ts, double Speed)> history, CancellationToken ct)
    {
        var body = new
        {
            dataset, sensor_id = sensorId, model_id = modelId, horizon_minutes = horizonMinutes,
            history = history.Select(h => new { timestamp = DateTime.SpecifyKind(h.Ts, DateTimeKind.Utc), speed = h.Speed }),
        };
        HttpResponseMessage res;
        try { res = await http.PostAsJsonAsync("/predict", body, Json, ct); }
        catch (HttpRequestException) { throw new AppException("The prediction service is not reachable.", 503); }

        if (!res.IsSuccessStatusCode)
            throw new AppException($"The prediction service rejected the request ({(int)res.StatusCode}).", res.StatusCode == System.Net.HttpStatusCode.NotFound ? 400 : 502);

        var r = await res.Content.ReadFromJsonAsync<MlResponse>(Json, ct) ?? throw new AppException("Empty response from prediction service.", 502);
        return new MlPredictResult(r.ModelVersion, r.Predictions.Select(p => (p.Timestamp, p.Speed)).ToList());
    }

    private record MlResponse(string ModelVersion, List<MlPoint> Predictions);
    private record MlPoint(DateTime Timestamp, double Speed);
}
