namespace TrafficMind.Mobile.Models;

public record AuthResponse(string Token, string Email, string DisplayName);
public record RegionDto(string Id, string Name, string Dataset, double[] Center, int Zoom);
public record SensorDto(string Id, string Name, string RegionId, double Lat, double Lng, string Road, bool IsMock);
public record SeriesPointDto(long T, double V);
public record PredictionDto(string SensorId, string Model, string ModelVersion, int HorizonMinutes,
                            List<SeriesPointDto> History, List<SeriesPointDto> Predicted, bool IsMock);
public record ApiError(string? Message);
