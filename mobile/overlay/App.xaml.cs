using TrafficMind.Mobile.Services;
using TrafficMind.Mobile.Views;

namespace TrafficMind.Mobile;

public partial class App : Application
{
    private readonly IServiceProvider _services;

    public App(IServiceProvider services)
    {
        InitializeComponent();
        UserAppTheme = AppTheme.Dark;
        _services = services;
    }

    protected override Window CreateWindow(IActivationState? activationState)
    {
        var session = _services.GetRequiredService<Session>();
        Page first = session.IsLoggedIn ? _services.GetRequiredService<AppShell>() : _services.GetRequiredService<LoginPage>();
        return new Window(first);
    }

    /// <summary>Swap the root page after sign-in / sign-out.</summary>
    public void ShowRoot(bool loggedIn)
    {
        var page = loggedIn ? (Page)_services.GetRequiredService<AppShell>() : _services.GetRequiredService<LoginPage>();
        if (Windows.Count > 0) Windows[0].Page = page;
    }
}
