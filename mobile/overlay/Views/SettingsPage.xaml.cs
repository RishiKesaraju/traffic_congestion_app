using TrafficMind.Mobile.Services;

namespace TrafficMind.Mobile.Views;

public partial class SettingsPage : ContentPage
{
    private readonly Session _session;

    public SettingsPage(Session session) { InitializeComponent(); _session = session; }

    protected override void OnAppearing() { base.OnAppearing(); NameLabel.Text = _session.DisplayName ?? "Guest"; }

    private void OnSignOut(object? sender, EventArgs e)
    {
        _session.SignOut();
        ((App)Application.Current!).ShowRoot(false);
    }
}
