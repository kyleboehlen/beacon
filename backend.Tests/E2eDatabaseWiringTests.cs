using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MongoDB.Driver;

namespace backend.Tests;

// Boots the real Program with a Mongo address nothing listens on: the driver connects lazily, and naming a database
// doesn't connect, so no test touches a shared database
public class E2eDatabaseWiringTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _application = factory.WithWebHostBuilder(builder =>
    {
        builder.UseEnvironment(Environments.Development);
        builder.UseSetting("E2E_DATABASE_ENABLED", "true");
        builder.UseSetting("ConnectionStrings:MongoDB", "mongodb://localhost:1");
        builder.ConfigureServices(services => services.AddSingleton<IStartupFilter, DatabaseNameProbe>());
    });

    [Fact]
    public async Task RequestWithTheE2eHeader_ResolvesTheE2eDatabase()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, DatabaseNameProbe.Path);
        request.Headers.Add("X-Beacon-E2E", "true");

        var databaseName = await SendAsync(request);

        Assert.Equal("beacon-e2e", databaseName);
    }

    [Fact]
    public async Task RequestWithoutTheE2eHeader_ResolvesTheDevDatabase()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, DatabaseNameProbe.Path);

        var databaseName = await SendAsync(request);

        Assert.Equal("beacon", databaseName);
    }

    private async Task<string> SendAsync(HttpRequestMessage request)
    {
        using var client = _application.CreateClient();
        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();

        return await response.Content.ReadAsStringAsync();
    }

    // Answers with the name of the IMongoDatabase that the request's own scope resolves, ahead of the app's pipeline
    private sealed class DatabaseNameProbe : IStartupFilter
    {
        public const string Path = "/test/database-name";

        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => application =>
        {
            application.Map(Path, probe => probe.Run(async context =>
            {
                var database = context.RequestServices.GetRequiredService<IMongoDatabase>();
                await context.Response.WriteAsync(database.DatabaseNamespace.DatabaseName);
            }));
            next(application);
        };
    }
}
