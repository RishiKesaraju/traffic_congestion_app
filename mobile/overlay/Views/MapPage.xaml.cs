using Microsoft.Maui.Controls.Maps;
using Microsoft.Maui.Maps;
using TrafficMind.Mobile.Services;

namespace TrafficMind.Mobile.Views;

public partial class MapPage : ContentPage
{
    private readonly ApiClient _api;
    private bool _loaded;

    public MapPage(ApiClient api) { InitializeComponent(); _api = api; }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        if (_loaded) return;
        try
        {
            var region = (await _api.RegionsAsync())[0];
            TrafficMap.MoveToRegion(MapSpan.FromCenterAndRadius(new Location(region.Center[0], region.Center[1]), Distance.FromKilometers(35)));
            var sensors = await _api.SensorsAsync(region.Id);
            foreach (var s in sensors)
                TrafficMap.Pins.Add(new Pin { Label = s.Name, Address = s.IsMock ? "Demo sensor" : s.Id, Location = new Location(s.Lat, s.Lng) });
            Status.Text = $"{sensors.Count} sensors"; _loaded = true;
        }
        catch (ApiException e) { Status.Text = e.Message; }
    }
}
