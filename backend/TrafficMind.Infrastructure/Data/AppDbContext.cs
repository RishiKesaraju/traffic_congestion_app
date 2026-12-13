using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using TrafficMind.Domain.Entities;
using TrafficMind.Infrastructure.Identity;

namespace TrafficMind.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<Region> Regions => Set<Region>();
    public DbSet<TrafficSensor> TrafficSensors => Set<TrafficSensor>();
    public DbSet<TrafficReading> TrafficReadings => Set<TrafficReading>();
    public DbSet<Prediction> Predictions => Set<Prediction>();
    public DbSet<PredictionValue> PredictionValues => Set<PredictionValue>();
    public DbSet<MLModel> MLModels => Set<MLModel>();
    public DbSet<ModelMetric> ModelMetrics => Set<ModelMetric>();
    public DbSet<Experiment> Experiments => Set<Experiment>();
    public DbSet<UserFeedback> UserFeedback => Set<UserFeedback>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);   // Identity tables

        b.Entity<Region>().HasIndex(r => r.Slug).IsUnique();
        b.Entity<TrafficSensor>(e =>
        {
            e.HasIndex(s => s.ExternalId).IsUnique();
            e.HasOne(s => s.Region).WithMany(r => r.Sensors).HasForeignKey(s => s.RegionId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<TrafficReading>(e =>
        {
            e.HasIndex(r => new { r.SensorId, r.TimestampUtc });
            e.HasOne(r => r.Sensor).WithMany().HasForeignKey(r => r.SensorId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<MLModel>().HasIndex(m => m.Slug).IsUnique();
        b.Entity<ModelMetric>().HasOne(m => m.MLModel).WithMany(m => m.Metrics).HasForeignKey(m => m.MLModelId);
        b.Entity<Experiment>().HasOne(x => x.MLModel).WithMany().HasForeignKey(x => x.MLModelId).OnDelete(DeleteBehavior.Restrict);

        b.Entity<Prediction>(e =>
        {
            e.HasOne(p => p.Sensor).WithMany().HasForeignKey(p => p.SensorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(p => p.MLModel).WithMany().HasForeignKey(p => p.MLModelId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(p => p.Values).WithOne().HasForeignKey(v => v.PredictionId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(p => new { p.UserId, p.CreatedAtUtc });
        });
        b.Entity<UserFeedback>(e =>
        {
            e.HasOne(f => f.Prediction).WithMany().HasForeignKey(f => f.PredictionId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<ApplicationUser>().WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
