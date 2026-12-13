using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using TrafficMind.Mobile.Services;

namespace TrafficMind.Mobile.ViewModels;

public partial class LoginViewModel(ApiClient api, Session session) : ObservableObject
{
    [ObservableProperty] private string email = "";
    [ObservableProperty] private string password = "";
    [ObservableProperty] private string error = "";
    [ObservableProperty, NotifyPropertyChangedFor(nameof(ButtonText))] private bool isBusy;

    public string ButtonText => IsBusy ? "One moment…" : "Sign in";

    [RelayCommand]
    private async Task SignInAsync()
    {
        if (IsBusy) return;
        IsBusy = true; Error = "";
        try
        {
            var r = await api.LoginAsync(Email.Trim(), Password);
            await session.SignInAsync(r.Token, r.DisplayName);
            ((App)Application.Current!).ShowRoot(true);
        }
        catch (ApiException e) { Error = e.Message; }
        finally { IsBusy = false; }
    }
}
