using Microsoft.EntityFrameworkCore;
using TrafficMind.Domain.Entities;

namespace TrafficMind.Infrastructure.Data;

/// <summary>
/// Seeds regions, the model plan, and — in Development only — MOCK sensors and MOCK readings so the whole
/// pipeline (web → API → ML service) works before the real METR-LA / PEMS-BAY data is imported in Phase 2.
/// Mock rows are always flagged IsMock and are not real traffic data.
/// </summary>
public static class DevSeeder
{
    public static async Task SeedAsync(AppDbContext db, bool includeMock)
    {
        if (!await db.Regions.AnyAsync())
        {
            db.Regions.AddRange(
                new Region { Slug = "la", Name = "Los Angeles", Dataset = "METR-LA", CenterLat = 34.07, CenterLng = -118.33, Zoom = 10 },
                new Region { Slug = "bay", Name = "San Francisco Bay Area", Dataset = "PEMS-BAY", CenterLat = 37.5, CenterLng = -122.0, Zoom = 9 });
        }
        if (!await db.MLModels.AnyAsync())
        {
            MLModel M(string slug, string name, string kind, ModelStatus st, string note) =>
                new() { Slug = slug, Name = name, Kind = kind, Status = st, Notes = note, Version = st == ModelStatus.Available ? "1.0.0" : "0.0.0" };
            db.MLModels.AddRange(
                M("persistence", "Persistence baseline", "Baseline", ModelStatus.Available, "Repeats the last observed speed. Every other model has to beat this."),
                M("lstm", "LSTM", "Recurrent", ModelStatus.Planned, "Learns temporal patterns per sensor."),
                M("gru", "GRU", "Recurrent", ModelStatus.Planned, "Lighter recurrent alternative to LSTM."),
                M("stgcn", "STGCN", "Graph", ModelStatus.Planned, "Graph convolutions over the sensor network plus temporal convolutions."),
                M("dcrnn", "DCRNN", "Graph", ModelStatus.Planned, "Diffusion convolution inside a recurrent encoder-decoder."),
                M("trafficmind-stgnn", "TrafficMind-STGNN", "Custom", ModelStatus.Planned, "Our own architecture. Judged against the others, not assumed better."));
        }
        await db.SaveChangesAsync();
        if (includeMock) await SeedMockAsync(db);
    }

    private static readonly Dictionary<string, (string Road, string Code, (double, double)[] Pts)[]> Corridors = new()
    {
        ["la"] = [
            ("I-405", "405", [(34.02, -118.4165), (34.06, -118.448), (34.15, -118.47), (34.25, -118.46)]),
            ("I-10", "10", [(34.03, -118.47), (34.04, -118.36), (34.045, -118.25), (34.07, -118.1)]),
            ("US-101", "101", [(34.056, -118.24), (34.1, -118.33), (34.145, -118.42), (34.165, -118.53)]),
            ("I-110", "110", [(33.93, -118.28), (34.02, -118.275), (34.06, -118.26)]),
            ("I-5", "5", [(34.03, -118.21), (34.12, -118.22), (34.22, -118.3)])],
        ["bay"] = [
            ("US-101", "101", [(37.33, -121.9), (37.45, -122.15), (37.6, -122.38), (37.78, -122.4)]),
            ("I-880", "880", [(37.35, -121.92), (37.55, -122.0), (37.72, -122.15), (37.82, -122.28)]),
            ("I-280", "280", [(37.3, -122.05), (37.45, -122.25), (37.65, -122.45)])],
    };

    private static async Task SeedMockAsync(AppDbContext db)
    {
        var regions = await db.Regions.ToDictionaryAsync(r => r.Slug);
        foreach (var (slug, roads) in Corridors)
            foreach (var (road, code, pts) in roads)
                for (var i = 0; i < 6; i++)
                {
                    var id = $"MOCK-{slug.ToUpperInvariant()}-{code}-{i + 1}";
                    if (await db.TrafficSensors.AnyAsync(s => s.ExternalId == id)) continue;
                    var (lat, lng) = Along(pts, i / 5.0);
                    db.TrafficSensors.Add(new TrafficSensor
                    {
                        ExternalId = id, Name = $"{road} · Sensor {i + 1}", Road = road, Latitude = lat, Longitude = lng,
                        IsMock = true, RegionId = regions[slug].Id
                    });
                }
        await db.SaveChangesAsync();

        // Refresh mock readings so "now" is always recent: last 24h at 5-minute spacing.
        await db.TrafficReadings.Where(r => r.Sensor.IsMock).ExecuteDeleteAsync();
        var end = new DateTime(DateTime.UtcNow.Ticks / TimeSpan.TicksPerMinute / 5 * TimeSpan.TicksPerMinute * 5, DateTimeKind.Utc);
        var sensors = await db.TrafficSensors.Where(s => s.IsMock).ToListAsync();
        foreach (var s in sensors)
            for (var k = 287; k >= 0; k--)
            {
                var ts = end.AddMinutes(-5 * k);
                db.TrafficReadings.Add(new TrafficReading { SensorId = s.Id, TimestampUtc = ts, SpeedMph = MockSpeed(s.ExternalId, ts) });
            }
        await db.SaveChangesAsync();
    }

    private static (double, double) Along((double Lat, double Lng)[] p, double f)
    {
        var seg = f * (p.Length - 1);
        var i = Math.Min((int)Math.Floor(seg), p.Length - 2);
        var k = seg - i;
        return (p[i].Lat + (p[i + 1].Lat - p[i].Lat) * k, p[i].Lng + (p[i + 1].Lng - p[i].Lng) * k);
    }

    /// <summary>Plausible weekday rush-hour curve. NOT real data.</summary>
    private static double MockSpeed(string id, DateTime utc)
    {
        var local = utc.ToLocalTime();
        var hour = local.Hour + local.Minute / 60.0;
        var h = Math.Abs(id.Aggregate(0, (a, c) => a * 31 + c));
        var sev = 0.5 + (h % 50) / 50.0;
        double Dip(double c, double w) => Math.Exp(-Math.Pow(hour - c, 2) / (2 * w * w));
        var rush = 38 * sev * (Dip(8, 1.1) + 1.15 * Dip(17.2, 1.5));
        var ms = new DateTimeOffset(utc).ToUnixTimeMilliseconds();
        var noise = Math.Sin(ms / 420000.0 + h) * 2.2 + Math.Sin(ms / 130000.0 + h * 2) * 1.2;
        return Math.Round(Math.Clamp(66 - rush + noise, 8, 70), 1);
    }
}
