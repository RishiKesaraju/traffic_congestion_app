using Microsoft.EntityFrameworkCore;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;
using TrafficMind.Domain.Entities;
using TrafficMind.Infrastructure.Data;

namespace TrafficMind.Infrastructure.Services;

public class PredictionService(AppDbContext db, IMlServiceClient ml) : IPredictionService
{
    private const int HistorySteps = 12;           // 60 minutes at 5-minute sampling
    private static readonly int[] Horizons = [15, 30, 60];

    public async Task<PredictionDto> CreateAsync(string userId, PredictionRequest req, CancellationToken ct)
    {
        if (!Horizons.Contains(req.HorizonMinutes)) throw new AppException("Horizon must be 15, 30 or 60 minutes.");

        var sensor = await db.TrafficSensors.Include(s => s.Region).FirstOrDefaultAsync(s => s.ExternalId == req.SensorId, ct)
                     ?? throw new AppException($"Sensor '{req.SensorId}' was not found.", 404);
        var model = await db.MLModels.FirstOrDefaultAsync(m => m.Slug == req.Model, ct)
                    ?? throw new AppException($"Model '{req.Model}' was not found.", 404);
        if (model.Status != ModelStatus.Available) throw new AppException($"{model.Name} has not been trained yet.", 400);

        var recent = await db.TrafficReadings.Where(r => r.SensorId == sensor.Id)
            .OrderByDescending(r => r.TimestampUtc).Take(HistorySteps).ToListAsync(ct);
        if (recent.Count < HistorySteps) throw new AppException("Not enough recent readings for this sensor.", 409);
        recent.Reverse();

        var result = await ml.PredictAsync(sensor.Region.Dataset, sensor.ExternalId, model.Slug, req.HorizonMinutes,
            recent.Select(r => (r.TimestampUtc, r.SpeedMph)).ToList(), ct);

        var entity = new Prediction
        {
            UserId = userId, SensorId = sensor.Id, MLModelId = model.Id, ModelVersion = result.ModelVersion, HorizonMinutes = req.HorizonMinutes,
            Values = result.Points.Select(p => new PredictionValue { TimestampUtc = DateTime.SpecifyKind(p.Ts, DateTimeKind.Utc), SpeedMph = p.Speed }).ToList(),
        };
        db.Predictions.Add(entity);
        await db.SaveChangesAsync(ct);

        return ToDto(entity, sensor, model, recent);
    }

    public async Task<PredictionDto?> GetAsync(Guid id, string userId)
    {
        var p = await db.Predictions.AsNoTracking().Include(x => x.Values).Include(x => x.Sensor).Include(x => x.MLModel)
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        return p is null ? null : ToDto(p, p.Sensor, p.MLModel, []);
    }

    public async Task<List<PredictionDto>> HistoryAsync(string userId, int take = 20)
    {
        var items = await db.Predictions.AsNoTracking().Include(x => x.Values).Include(x => x.Sensor).Include(x => x.MLModel)
            .Where(x => x.UserId == userId).OrderByDescending(x => x.CreatedAtUtc).Take(take).ToListAsync();
        return items.Select(p => ToDto(p, p.Sensor, p.MLModel, [])).ToList();
    }

    private static long Ms(DateTime t) => new DateTimeOffset(DateTime.SpecifyKind(t, DateTimeKind.Utc)).ToUnixTimeMilliseconds();

    private static PredictionDto ToDto(Prediction p, TrafficSensor s, MLModel m, List<TrafficReading> history) => new(
        s.ExternalId, m.Slug, p.ModelVersion, p.HorizonMinutes,
        history.Select(h => new SeriesPointDto(Ms(h.TimestampUtc), h.SpeedMph)).ToList(),
        p.Values.OrderBy(v => v.TimestampUtc).Select(v => new SeriesPointDto(Ms(v.TimestampUtc), v.SpeedMph)).ToList(),
        s.IsMock);
}
