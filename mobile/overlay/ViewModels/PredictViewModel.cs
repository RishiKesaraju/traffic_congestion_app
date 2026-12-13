using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using TrafficMind.Mobile.Controls;
using TrafficMind.Mobile.Models;
using TrafficMind.Mobile.Services;

namespace TrafficMind.Mobile.ViewModels;

public partial class PredictViewModel(ApiClient api) : ObservableObject
{
    public ObservableCollection<SensorDto> Sensors { get; } = [];
    public int[] Horizons { get; } = [15, 30, 60];
    public ForecastDrawable Drawable { get; } = new();

    [ObservableProperty] private SensorDto? selectedSensor;
    [ObservableProperty] private int selectedHorizon = 30;
    [ObservableProperty] private string summary = "Pick a sensor and run a prediction.";
    [ObservableProperty] private string error = "";
    [ObservableProperty] private bool isBusy;
    [ObservableProperty] private Color summaryColor = Colors.White;

    public event Action? ChartChanged;

    [RelayCommand]
    public async Task LoadAsync()
    {
        if (Sensors.Count > 0) return;
        try
        {
            var regions = await api.RegionsAsync();
            foreach (var s in await api.SensorsAsync(regions[0].Id)) Sensors.Add(s);
            SelectedSensor = Sensors.FirstOrDefault();
        }
        catch (ApiException e) { Error = e.Message; }
    }

    [RelayCommand]
    private async Task RunAsync()
    {
        if (SelectedSensor is null || IsBusy) return;
        IsBusy = true; Error = "";
        try
        {
            var r = await api.PredictAsync(SelectedSensor.Id, "persistence", SelectedHorizon);
            Drawable.History = r.History; Drawable.Predicted = r.Predicted;
            var end = r.Predicted[^1].V;
            Summary = $"{Math.Round(r.History[^1].V)} mph now → {Math.Round(end)} mph in {r.HorizonMinutes} min";
            SummaryColor = Palette.Speed(end);
            ChartChanged?.Invoke();
        }
        catch (ApiException e) { Error = e.Message; }
        finally { IsBusy = false; }
    }
}
