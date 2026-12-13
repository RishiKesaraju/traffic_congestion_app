using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TrafficMind.Application.Dtos;
using TrafficMind.Application.Interfaces;
using TrafficMind.Infrastructure.Identity;

namespace TrafficMind.Infrastructure.Services;

public class AuthService(UserManager<ApplicationUser> users, IConfiguration config) : IAuthService
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest r)
    {
        var user = new ApplicationUser { UserName = r.Email, Email = r.Email, DisplayName = r.DisplayName };
        var result = await users.CreateAsync(user, r.Password);
        if (!result.Succeeded)
            throw new AppException(string.Join(" ", result.Errors.Select(e => e.Description)), 400);
        return Issue(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest r)
    {
        var user = await users.FindByEmailAsync(r.Email);
        // Same message for unknown user and wrong password: do not reveal which accounts exist.
        if (user is null || !await users.CheckPasswordAsync(user, r.Password))
            throw new AppException("Email or password is incorrect.", 401);
        return Issue(user);
    }

    private AuthResponse Issue(ApplicationUser user)
    {
        var key = config["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured.");
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"], audience: config["Jwt:Audience"],
            claims: [new Claim(ClaimTypes.NameIdentifier, user.Id), new Claim(ClaimTypes.Email, user.Email!), new Claim("name", user.DisplayName)],
            expires: DateTime.UtcNow.AddHours(12), signingCredentials: creds);
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token), user.Email!, user.DisplayName);
    }
}
