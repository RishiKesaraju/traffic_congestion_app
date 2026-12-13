using System.Net.Http.Headers;
using System.Net.Http.Json;
using TrafficMind.Mobile.Models;

namespace TrafficMind.Mobile.Services;

public class ApiException(string message) : Exception(message);

public class ApiClient
{
    private readonly HttpClient _http;
    private readonly Session _session;

    // iOS simulator shares the Mac's network, so localhost works. Android emulator would need 10.0.2.2.
    private static string BaseUrl => DeviceInfo.Platform == DevicePlatform.Android ? "https://10.0.2.2:7100/api/" : "https://localhost:7100/api/";

    public ApiClient(Session session)
    {
        _session = session;
#if DEBUG && (IOS || MACCATALYST)
        // The ASP.NET dev certificate is not trusted inside the simulator. DEBUG builds only, localhost only.
        var handler = new Foundation.NSUrlSessionHandler { TrustOverrideForUrl = (_, url, _) => url.StartsWith("https://localhost") };
        _http = new HttpClient(handler) { BaseAddress = new Uri(BaseUrl), Timeout = TimeSpan.FromSeconds(20) };
#elif DEBUG
        var handler = new HttpClientHandler
        {
            ServerCertificateCustomValidationCallback = (req, _, _, _) => req?.RequestUri?.Host is "localhost" or "10.0.2.2"
        };
        _http = new HttpClient(handler) { BaseAddress = new Uri(BaseUrl), Timeout = TimeSpan.FromSeconds(20) };
#else
        _http = new HttpClient { BaseAddress = new Uri(BaseUrl), Timeout = TimeSpan.FromSeconds(20) };
#endif
    }

    public Task<AuthResponse> LoginAsync(string email, string password) => SendAsync<AuthResponse>(HttpMethod.Post, "auth/login", new { email, password }, auth: false);
    public Task<List<RegionDto>> RegionsAsync() => SendAsync<List<RegionDto>>(HttpMethod.Get, "regions", null, auth: false);
    public Task<List<SensorDto>> SensorsAsync(string regionId) => SendAsync<List<SensorDto>>(HttpMethod.Get, $"sensors?regionId={regionId}", null, auth: false);
    public Task<PredictionDto> PredictAsync(string sensorId, string model, int horizon) =>
        SendAsync<PredictionDto>(HttpMethod.Post, "predictions", new { sensorId, model, horizonMinutes = horizon }, auth: true);

    private async Task<T> SendAsync<T>(HttpMethod method, string path, object? body, bool auth)
    {
        using var req = new HttpRequestMessage(method, path);
        if (body is not null) req.Content = JsonContent.Create(body);
        if (auth && _session.Token is { } t) req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", t);
        HttpResponseMessage res;
        try { res = await _http.SendAsync(req); }
        catch (Exception) { throw new ApiException("Can't reach the TrafficMind API. Is it running?"); }

        if (!res.IsSuccessStatusCode)
        {
            var err = await res.Content.ReadFromJsonAsync<ApiError>().ContinueWith(t2 => t2.IsCompletedSuccessfully ? t2.Result : null);
            throw new ApiException(err?.Message ?? $"Request failed ({(int)res.StatusCode}).");
        }
        return (await res.Content.ReadFromJsonAsync<T>())!;
    }
}
