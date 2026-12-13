using TrafficMind.Mobile.Models;

namespace TrafficMind.Mobile.Controls;

/// <summary>Observed (solid white) vs predicted (dashed blue) speed, drawn on a GraphicsView.</summary>
public class ForecastDrawable : IDrawable
{
    public List<SeriesPointDto> History { get; set; } = [];
    public List<SeriesPointDto> Predicted { get; set; } = [];

    public void Draw(ICanvas canvas, RectF r)
    {
        canvas.FillColor = Color.FromArgb("#101722"); canvas.FillRoundedRectangle(r, 20);
        if (History.Count == 0) return;
        const float pad = 18;
        var all = History.Concat(Predicted).ToList();
        var t0 = all.Min(p => p.T); var t1 = all.Max(p => p.T);
        float X(long t) => pad + (float)(t - t0) / Math.Max(1, t1 - t0) * (r.Width - pad * 2);
        float Y(double v) => r.Height - pad - (float)(v / 80.0) * (r.Height - pad * 2);

        canvas.StrokeColor = Color.FromArgb("#1F2B3B"); canvas.StrokeSize = 1;
        foreach (var g in new[] { 20, 40, 60 }) canvas.DrawLine(pad, Y(g), r.Width - pad, Y(g));

        Path(canvas, History, Colors.White, null);
        var bridge = new List<SeriesPointDto> { History[^1] }; bridge.AddRange(Predicted);
        Path(canvas, bridge, Color.FromArgb("#5B8CFF"), [6, 5]);

        void Path(ICanvas c, List<SeriesPointDto> pts, Color col, float[]? dash)
        {
            if (pts.Count < 2) return;
            var p = new PathF(X(pts[0].T), Y(pts[0].V));
            for (var i = 1; i < pts.Count; i++) p.LineTo(X(pts[i].T), Y(pts[i].V));
            c.StrokeColor = col; c.StrokeSize = 3; c.StrokeLineCap = LineCap.Round; c.StrokeDashPattern = dash;
            c.DrawPath(p);
            c.StrokeDashPattern = null;
        }
    }
}
