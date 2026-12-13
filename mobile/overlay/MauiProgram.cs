using Microsoft.Extensions.Logging;
using TrafficMind.Mobile.Services;
using TrafficMind.Mobile.ViewModels;
using TrafficMind.Mobile.Views;

namespace TrafficMind.Mobile;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder.UseMauiApp<App>().UseMauiMaps();

        builder.Services.AddSingleton<Session>();
        builder.Services.AddSingleton<ApiClient>();
        builder.Services.AddSingleton<AppShell>();

        builder.Services.AddTransient<LoginViewModel>();
        builder.Services.AddTransient<LoginPage>();
        builder.Services.AddTransient<DashboardPage>();
        builder.Services.AddTransient<MapPage>();
        builder.Services.AddTransient<PredictViewModel>();
        builder.Services.AddTransient<PredictPage>();
        builder.Services.AddTransient<SettingsPage>();
#if DEBUG
        builder.Logging.AddDebug();
#endif
        return builder.Build();
    }
}
