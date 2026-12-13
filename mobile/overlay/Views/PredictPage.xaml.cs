using TrafficMind.Mobile.ViewModels;

namespace TrafficMind.Mobile.Views;

public partial class PredictPage : ContentPage
{
    private readonly PredictViewModel _vm;

    public PredictPage(PredictViewModel vm)
    {
        InitializeComponent();
        BindingContext = _vm = vm;
        Chart.Drawable = vm.Drawable;
        vm.ChartChanged += () => Chart.Invalidate();
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        await _vm.LoadCommand.ExecuteAsync(null);
    }
}
