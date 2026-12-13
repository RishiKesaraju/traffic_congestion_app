using TrafficMind.Mobile.Controls;
using TrafficMind.Mobile.ViewModels;

namespace TrafficMind.Mobile.Views;

public partial class LoginPage : ContentPage
{
    private bool _running = true;

    public LoginPage(LoginViewModel vm)
    {
        InitializeComponent();
        BindingContext = vm;
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        _running = true;
        await Card.FadeTo(1, 600, Easing.CubicOut);
        double[] speeds = [66, 66, 40, 66, 22, 40, 66, 58];
        for (var i = 0; i < speeds.Length; i++) _ = Drive(i, speeds[i]);
    }

    protected override void OnDisappearing() { base.OnDisappearing(); _running = false; }

    /// <summary>A light streak that drives across the screen at a speed-coloured pace.</summary>
    private async Task Drive(int lane, double mph)
    {
        var bar = new BoxView { HeightRequest = 2, WidthRequest = 120, Color = Palette.Speed(mph), CornerRadius = 1, Opacity = .6 };
        AbsoluteLayout.SetLayoutBounds(bar, new Rect(-140, 60 + lane * 70, 120, 2));
        Lanes.Add(bar);
        await Task.Delay(lane * 400);
        while (_running)
        {
            bar.TranslationX = 0;
            await bar.TranslateTo(Width + 280, 0, (uint)(9000 - mph * 80), Easing.Linear);
        }
    }
}
