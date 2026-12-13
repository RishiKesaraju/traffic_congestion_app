using Microsoft.EntityFrameworkCore;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;
using TrafficMind.Domain.Entities;
using TrafficMind.Infrastructure.Data;

namespace TrafficMind.Infrastructure.Services;

public class TrafficQueries(AppDbContext db) : ITrafficQueries
{
    public async Task<List<RegionDto>> GetRegionsAsync() =>
        (await db.Regions.AsNoTracking().OrderBy(r => r.Id).ToListAsync())
        .Select(r => new RegionDto(r.Slug, r.Name, r.Dataset, [r.CenterLat, r.CenterLng], r.Zoom)).ToList();

    public async Task<List<SensorDto>> GetSensorsAsync(string? regionSlug)
    {
        var q = db.TrafficSensors.AsNoTracking().Include(s => s.Region).AsQueryable();
        if (!string.IsNullOrWhiteSpace(regionSlug)) q = q.Where(s => s.Region.Slug == regionSlug);
        return await q.OrderBy(s => s.Id).Select(s => new SensorDto(s.ExternalId, s.Name, s.Region.Slug, s.Latitude, s.Longitude, s.Road, s.IsMock)).ToListAsync();
    }

    public Task<SensorDto?> GetSensorAsync(string externalId) =>
        db.TrafficSensors.AsNoTracking().Where(s => s.ExternalId == externalId)
            .Select(s => new SensorDto(s.ExternalId, s.Name, s.Region.Slug, s.Latitude, s.Longitude, s.Road, s.IsMock))
            .FirstOrDefaultAsync();

    public async Task<List<ModelDto>> GetModelsAsync()
    {
        var models = await db.MLModels.AsNoTracking().Include(m => m.Metrics).OrderBy(m => m.Id).ToListAsync();
        return models.Select(m =>
        {
            var latest = m.Metrics.OrderByDescending(x => x.EvaluatedAtUtc).FirstOrDefault();
            return new ModelDto(m.Slug, m.Name, m.Kind, m.Status.ToString().ToLowerInvariant(), m.Notes,
                latest?.Mae, latest?.Rmse, latest?.Mape, latest?.LatencyMs);
        }).ToList();
    }

    public async Task<OverviewDto> GetOverviewAsync() => new(
        await db.Regions.CountAsync(), await db.TrafficSensors.CountAsync(), await db.Predictions.CountAsync(),
        await db.MLModels.CountAsync(m => m.Status == ModelStatus.Available));
}
