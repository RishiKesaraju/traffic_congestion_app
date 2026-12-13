using Microsoft.EntityFrameworkCore;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;
using TrafficMind.Domain.Entities;
using TrafficMind.Infrastructure.Data;
using TrafficMind.Infrastructure.Services;

namespace TrafficMind.Tests;

public class PredictionServiceTests
{
    private sealed class FakeMl : IMlServiceClient
    {
        public Task<MlPredictResult> PredictAsync(string dataset, string sensorId, string modelId, int horizon,
            IReadOnlyList<(DateTime Ts, double Speed)> history, CancellationToken ct)
        {
            var last = history[^1];
            return Task.FromResult(new MlPredictResult("test",
                Enumerable.Range(1, horizon / 5).Select(i => (last.Ts.AddMinutes(5 * i), last.Speed)).ToList()));
        }
    }

    private static async Task<(AppDbContext, PredictionService)> SetupAsync(ModelStatus status = ModelStatus.Available, int readings = 12)
    {
        var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var region = new Region { Slug = "la", Name = "LA", Dataset = "METR-LA" };
        var sensor = new TrafficSensor { ExternalId = "S1", Name = "S1", Region = region };
        db.MLModels.Add(new MLModel { Slug = "persistence", Name = "Persistence", Status = status, Version = "1" });
        db.TrafficSensors.Add(sensor);
        for (var i = 0; i < readings; i++)
            db.TrafficReadings.Add(new TrafficReading { Sensor = sensor, TimestampUtc = DateTime.UtcNow.AddMinutes(-5 * (readings - i)), SpeedMph = 50 });
        await db.SaveChangesAsync();
        return (db, new PredictionService(db, new FakeMl()));
    }

    [Fact]
    public async Task Creates_prediction_with_expected_number_of_points()
    {
        var (db, svc) = await SetupAsync();
        var dto = await svc.CreateAsync("u1", new PredictionRequest("S1", "persistence", 30), default);
        Assert.Equal(6, dto.Predicted.Count);
        Assert.Equal(12, dto.History.Count);
        Assert.Equal(1, await db.Predictions.CountAsync());
    }

    [Fact]
    public async Task Rejects_untrained_model()
    {
        var (_, svc) = await SetupAsync(ModelStatus.Planned);
        var ex = await Assert.ThrowsAsync<AppException>(() => svc.CreateAsync("u1", new PredictionRequest("S1", "persistence", 15), default));
        Assert.Equal(400, ex.Status);
    }

    [Fact]
    public async Task Requires_enough_history()
    {
        var (_, svc) = await SetupAsync(readings: 5);
        var ex = await Assert.ThrowsAsync<AppException>(() => svc.CreateAsync("u1", new PredictionRequest("S1", "persistence", 15), default));
        Assert.Equal(409, ex.Status);
    }
}
