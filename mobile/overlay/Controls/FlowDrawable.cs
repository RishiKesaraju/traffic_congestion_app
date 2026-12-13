namespace TrafficMind.Mobile.Controls;

/// <summary>
/// Animated road network: cars slow down inside a jam that drifts upstream and deepens as `Minutes` grows.
/// Same simulation as the web dashboard hero. Demo visualisation, not real traffic.
/// </summary>
public class FlowDrawable : IDrawable
{
    private record Road(PointF[] Pts, float[] Len, float Total, double JamAt, double JamAmp);
    private record Car(int R, double S, float Lane, double V) { public double S2 { get; set; } = S; }

    private static readonly (PointF[] pts, double at, double amp)[] Raw =
    [
        ([new(.02f,.78f), new(.25f,.62f), new(.5f,.55f), new(.75f,.3f), new(.98f,.22f)], .55, .9),
        ([new(.02f,.35f), new(.3f,.4f), new(.55f,.5f), new(.8f,.72f), new(.98f,.8f)], .7, .7),
        ([new(.15f,.02f), new(.3f,.3f), new(.42f,.55f), new(.5f,.98f)], .4, .55),
        ([new(.72f,.02f), new(.66f,.35f), new(.7f,.6f), new(.88f,.98f)], .6, .8),
        ([new(.02f,.12f), new(.35f,.18f), new(.7f,.12f), new(.98f,.1f)], .3, .25),
    ];

    private readonly List<Road> _roads = [];
    private readonly List<Car> _cars = [];
    private float _w = 1, _h = 1;

    public double Minutes { get; set; }

    public FlowDrawable()
    {
        foreach (var (pts, at, amp) in Raw)
        {
            var len = new float[pts.Length]; float total = 0;
            for (var i = 1; i < pts.Length; i++) { total += MathF.Hypot(pts[i].X - pts[i - 1].X, pts[i].Y - pts[i - 1].Y); len[i] = total; }
            _roads.Add(new Road(pts, len, total, at, amp));
        }
        var rnd = new Random(7);
        for (var r = 0; r < _roads.Count; r++)
            for (var k = 0; k < 40; k++) _cars.Add(new Car(r, rnd.NextDouble(), (float)(rnd.NextDouble() - .5) * 9, .85 + rnd.NextDouble() * .3));
    }

    public double Speed(int road, double s)
    {
        var r = _roads[road];
        var center = r.JamAt - 0.0022 * Minutes;
        var amp = Math.Min(1, r.JamAmp * (0.25 + Minutes / 45));
        var j = amp * Math.Exp(-Math.Pow(s - center, 2) / (2 * 0.075 * 0.075));
        return 66 * (1 - 0.82 * j);
    }

    public double AverageSpeed() => Enumerable.Range(0, _roads.Count).SelectMany(r => Enumerable.Range(0, 21).Select(i => Speed(r, i / 20.0))).Average();
    public int JammedRoads() => Enumerable.Range(0, _roads.Count).Count(r => Enumerable.Range(0, 21).Any(i => Speed(r, i / 20.0) < 30));

    public void Step(float dt)
    {
        foreach (var c in _cars)
        {
            var mph = Speed(c.R, c.S2) * c.V;
            c.S2 += mph / 66 * dt * 0.09 / _roads[c.R].Total;
            if (c.S2 > 1) c.S2 = 0;
        }
    }

    private (float x, float y, float a) At(Road r, double s)
    {
        var d = (float)s * r.Total; var i = 1;
        while (i < r.Len.Length - 1 && r.Len[i] < d) i++;
        var k = (d - r.Len[i - 1]) / (r.Len[i] - r.Len[i - 1] + 1e-6f);
        var p0 = r.Pts[i - 1]; var p1 = r.Pts[i];
        return (p0.X + (p1.X - p0.X) * k, p0.Y + (p1.Y - p0.Y) * k, MathF.Atan2((p1.Y - p0.Y) * _h, (p1.X - p0.X) * _w));
    }

    public void Draw(ICanvas canvas, RectF dirty)
    {
        _w = dirty.Width; _h = dirty.Height;
        canvas.FillColor = Color.FromArgb("#0A0E14");
        canvas.FillRectangle(dirty);

        canvas.StrokeLineCap = LineCap.Round; canvas.StrokeSize = 14;
        for (var ri = 0; ri < _roads.Count; ri++)
            for (var i = 0; i < 40; i++)
            {
                var (x0, y0, _) = At(_roads[ri], i / 40.0); var (x1, y1, _) = At(_roads[ri], (i + 1) / 40.0);
                canvas.StrokeColor = Palette.Speed(Speed(ri, (i + .5) / 40)).WithAlpha(.10f);
                canvas.DrawLine(x0 * _w, y0 * _h, x1 * _w, y1 * _h);
            }

        canvas.StrokeSize = 2.4f;
        foreach (var c in _cars)
        {
            var (x, y, a) = At(_roads[c.R], c.S2);
            var mph = Speed(c.R, c.S2) * c.V;
            var px = x * _w - MathF.Sin(a) * c.Lane; var py = y * _h + MathF.Cos(a) * c.Lane;
            var tail = 4 + (float)mph * .22f;
            canvas.StrokeColor = Palette.Speed(mph);
            canvas.DrawLine(px, py, px - MathF.Cos(a) * tail, py - MathF.Sin(a) * tail);
        }
    }
}
