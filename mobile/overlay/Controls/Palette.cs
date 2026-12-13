namespace TrafficMind.Mobile.Controls;

public static class Palette
{
    /// <summary>Same flow/slow/jam gradient as the web app (mph -> colour).</summary>
    public static Color Speed(double mph)
    {
        (double s, float r, float g, float b)[] stops = [(15, 255, 61, 110), (35, 255, 181, 36), (60, 46, 230, 166)];
        if (mph <= stops[0].s) return Color.FromRgb((int)stops[0].r, (int)stops[0].g, (int)stops[0].b);
        for (var i = 1; i < stops.Length; i++)
        {
            if (mph > stops[i].s) continue;
            var f = (float)((mph - stops[i - 1].s) / (stops[i].s - stops[i - 1].s));
            return Color.FromRgb((int)(stops[i - 1].r + (stops[i].r - stops[i - 1].r) * f),
                                 (int)(stops[i - 1].g + (stops[i].g - stops[i - 1].g) * f),
                                 (int)(stops[i - 1].b + (stops[i].b - stops[i - 1].b) * f));
        }
        return Color.FromRgb(46, 230, 166);
    }
}
