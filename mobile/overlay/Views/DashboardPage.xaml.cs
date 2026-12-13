using TrafficMind.Mobile.Controls;

namespace TrafficMind.Mobile.Views;

public partial class DashboardPage : ContentPage
{
    private FlowDrawable Flow => (FlowDrawable)Resources["Flow"];
    private bool _running;

    public DashboardPage()
    {
        InitializeComponent();
        Update();
    }

    private void OnScrub(object? sender, ValueChangedEventArgs e) { Flow.Minutes = Math.Round(e.NewValue); Update(); }

    private void Update()
    {
        var m = (int)Flow.Minutes;
        Headline.Text = m == 0 ? "Where will traffic be right now?" : $"Where will traffic be in {m} minutes?";
        var avg = Flow.AverageSpeed();
        AvgLabel.Text = $"{Math.Round(avg)} mph"; AvgLabel.TextColor = Palette.Speed(avg);
        var jams = Flow.JammedRoads();
        JamLabel.Text = jams.ToString(); JamLabel.TextColor = jams > 0 ? Palette.Speed(15) : Palette.Speed(60);
    }

    protected override void OnAppearing()
    {
        base.OnAppearing();
        _running = true;
        // ~60 fps render loop; stops when the tab is left.
        Dispatcher.StartTimer(TimeSpan.FromMilliseconds(16), () =>
        {
            Flow.Step(.016f);
            Canvas.Invalidate();
            return _running;
        });
    }

    protected override void OnDisappearing() { base.OnDisappearing(); _running = false; }
}
