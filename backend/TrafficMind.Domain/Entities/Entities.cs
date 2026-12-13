namespace TrafficMind.Domain.Entities;

public enum ModelStatus { Planned = 0, Training = 1, Available = 2 }

public class Region
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string Dataset { get; set; } = "";          // METR-LA | PEMS-BAY
    public double CenterLat { get; set; }
    public double CenterLng { get; set; }
    public int Zoom { get; set; }
    public List<TrafficSensor> Sensors { get; set; } = [];
}

public class TrafficSensor
{
    public int Id { get; set; }
    public string ExternalId { get; set; } = "";       // id used by the datasets / API
    public string Name { get; set; } = "";
    public string Road { get; set; } = "";
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public bool IsMock { get; set; }
    public int RegionId { get; set; }
    public Region Region { get; set; } = null!;
}

public class TrafficReading
{
    public long Id { get; set; }
    public int SensorId { get; set; }
    public TrafficSensor Sensor { get; set; } = null!;
    public DateTime TimestampUtc { get; set; }
    public double SpeedMph { get; set; }
}

public class MLModel
{
    public int Id { get; set; }
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string Kind { get; set; } = "";
    public string Version { get; set; } = "0.0.0";
    public ModelStatus Status { get; set; }
    public string Notes { get; set; } = "";
    public List<ModelMetric> Metrics { get; set; } = [];
}

public class ModelMetric
{
    public int Id { get; set; }
    public int MLModelId { get; set; }
    public MLModel MLModel { get; set; } = null!;
    public string Dataset { get; set; } = "";
    public int HorizonMinutes { get; set; }
    public double Mae { get; set; }
    public double Rmse { get; set; }
    public double Mape { get; set; }
    public double LatencyMs { get; set; }
    public DateTime EvaluatedAtUtc { get; set; }
}

public class Experiment
{
    public int Id { get; set; }
    public string MlflowRunId { get; set; } = "";
    public int MLModelId { get; set; }
    public MLModel MLModel { get; set; } = null!;
    public string Name { get; set; } = "";
    public string ConfigJson { get; set; } = "{}";
    public DateTime StartedAtUtc { get; set; }
}

public class Prediction
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = "";
    public int SensorId { get; set; }
    public TrafficSensor Sensor { get; set; } = null!;
    public int MLModelId { get; set; }
    public MLModel MLModel { get; set; } = null!;
    public string ModelVersion { get; set; } = "";
    public int HorizonMinutes { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public List<PredictionValue> Values { get; set; } = [];
}

public class PredictionValue
{
    public long Id { get; set; }
    public Guid PredictionId { get; set; }
    public DateTime TimestampUtc { get; set; }
    public double SpeedMph { get; set; }
}

public class UserFeedback
{
    public int Id { get; set; }
    public Guid PredictionId { get; set; }
    public Prediction Prediction { get; set; } = null!;
    public string UserId { get; set; } = "";
    public int Rating { get; set; }
    public string? Comment { get; set; }
}
