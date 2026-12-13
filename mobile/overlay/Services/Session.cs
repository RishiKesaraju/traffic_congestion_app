namespace TrafficMind.Mobile.Services;

/// <summary>Holds the JWT in the platform's secure storage (Keychain on iOS).</summary>
public class Session
{
    private const string TokenKey = "tm_token", NameKey = "tm_name";
    public string? Token { get; private set; }
    public string? DisplayName { get; private set; }
    public bool IsLoggedIn => !string.IsNullOrEmpty(Token);

    public Session()
    {
        try
        {
            Token = SecureStorage.Default.GetAsync(TokenKey).GetAwaiter().GetResult();
            DisplayName = SecureStorage.Default.GetAsync(NameKey).GetAwaiter().GetResult();
        }
        catch { /* corrupted keychain entry: start signed out */ }
    }

    public async Task SignInAsync(string token, string name)
    {
        Token = token; DisplayName = name;
        await SecureStorage.Default.SetAsync(TokenKey, token);
        await SecureStorage.Default.SetAsync(NameKey, name);
    }

    public void SignOut()
    {
        Token = null; DisplayName = null;
        SecureStorage.Default.Remove(TokenKey);
        SecureStorage.Default.Remove(NameKey);
    }
}
