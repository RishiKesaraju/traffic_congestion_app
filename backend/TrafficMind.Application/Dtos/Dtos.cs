using System.ComponentModel.DataAnnotations;

namespace TrafficMind.Application.Dtos;

public record RegisterRequest([Required, StringLength(60, MinimumLength = 2)] string DisplayName,
                              [Required, EmailAddress] string Email,
                              [Required, StringLength(100, MinimumLength = 8)] string Password);
public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record AuthResponse(string Token, string Email, string DisplayName);

public record RegionDto(string Id, string Name, string Dataset, double[] Center, int Zoom);
public record SensorDto(string Id, string Name, string RegionId, double Lat, double Lng, string Road, bool IsMock);

public record PredictionRequest([Required] string SensorId, string Model = "persistence",
                                [Range(15, 60)] int HorizonMinutes = 60);
public record SeriesPointDto(long T, double V);
public record PredictionDto(string SensorId, string Model, string ModelVersion, int HorizonMinutes,
                            List<SeriesPointDto> History, List<SeriesPointDto> Predicted, bool IsMock);

public record ModelDto(string Id, string Name, string Kind, string Status, string Note,
                       double? Mae, double? Rmse, double? Mape, double? LatencyMs);
public record OverviewDto(int Regions, int Sensors, int Predictions, int ModelsAvailable);

/// <summary>Thrown for expected, user-facing failures. Mapped to ProblemDetails by the API.</summary>
public class AppException(string message, int status = 400) : Exception(message) { public int Status { get; } = status; }
