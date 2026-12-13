using Microsoft.AspNetCore.Identity;

namespace TrafficMind.Infrastructure.Identity;

public class ApplicationUser : IdentityUser
{
    public string DisplayName { get; set; } = "";
}
