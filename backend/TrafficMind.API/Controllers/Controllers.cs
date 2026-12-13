using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;

namespace TrafficMind.API.Controllers;

[ApiController, Route("api/auth")]
public class AuthController(IAuthService auth) : ControllerBase
{
    [HttpPost("register")] public async Task<AuthResponse> Register(RegisterRequest r) => await auth.RegisterAsync(r);
    [HttpPost("login")] public async Task<AuthResponse> Login(LoginRequest r) => await auth.LoginAsync(r);
}

[ApiController, Route("api")]
public class TrafficController(ITrafficQueries q) : ControllerBase
{
    [HttpGet("regions")] public Task<List<RegionDto>> Regions() => q.GetRegionsAsync();

    [HttpGet("sensors")] public Task<List<SensorDto>> Sensors([FromQuery] string? regionId) => q.GetSensorsAsync(regionId);

    [HttpGet("sensors/{id}")]
    public async Task<ActionResult<SensorDto>> Sensor(string id) => await q.GetSensorAsync(id) is { } s ? s : NotFound(new { message = "Sensor not found." });

    [HttpGet("models")] public Task<List<ModelDto>> Models() => q.GetModelsAsync();

    /// <summary>Metrics per model (empty until experiments have been evaluated).</summary>
    [HttpGet("models/performance")]
    public async Task<List<ModelDto>> Performance() => (await q.GetModelsAsync()).Where(m => m.Mae is not null).ToList();

    [Authorize, HttpGet("analytics/overview")] public Task<OverviewDto> Overview() => q.GetOverviewAsync();
}

[ApiController, Authorize, Route("api/predictions")]
public class PredictionsController(IPredictionService svc) : ControllerBase
{
    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpPost] public Task<PredictionDto> Create(PredictionRequest r, CancellationToken ct) => svc.CreateAsync(UserId, r, ct);

    [HttpGet("history")] public Task<List<PredictionDto>> History() => svc.HistoryAsync(UserId);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PredictionDto>> Get(Guid id) => await svc.GetAsync(id, UserId) is { } p ? p : NotFound(new { message = "Prediction not found." });
}
