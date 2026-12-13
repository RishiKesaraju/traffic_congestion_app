using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TrafficMind.Application.Interfaces;
using TrafficMind.Infrastructure.Data;
using TrafficMind.Infrastructure.Identity;
using TrafficMind.Infrastructure.Services;

namespace TrafficMind.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<AppDbContext>(o => o.UseSqlServer(config.GetConnectionString("Default")));

        services.AddIdentityCore<ApplicationUser>(o =>
        {
            o.Password.RequiredLength = 8;
            o.User.RequireUniqueEmail = true;
        }).AddEntityFrameworkStores<AppDbContext>();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ITrafficQueries, TrafficQueries>();
        services.AddScoped<IPredictionService, PredictionService>();
        services.AddHttpClient<IMlServiceClient, MlServiceClient>(c =>
        {
            c.BaseAddress = new Uri(config["MlService:BaseUrl"] ?? "http://localhost:8000");
            c.Timeout = TimeSpan.FromSeconds(15);
        });
        return services;
    }
}
