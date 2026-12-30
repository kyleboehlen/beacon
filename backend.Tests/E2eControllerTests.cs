using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MongoDB.Driver;

namespace backend.Tests;

// Boots the real Program with a stand-in IMongoClient, so no test touches a shared database
public class E2eControllerTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private const string CleanupRoute = "/api/E2e/Database";

    private WebApplicationFactory<Program> BackendFor(
        string environmentName, bool flagEnabled, StandInMongoClient standIn) =>
        factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment(environmentName);
            if (flagEnabled)
            {
                builder.UseSetting("E2E_DATABASE_ENABLED", "true");
            }

            builder.ConfigureTestServices(services => services.AddSingleton(standIn.Client));
        });

    // https, so Production's UseHttpsRedirection can't turn the request into a redirect
    private static HttpClient ClientFor(WebApplicationFactory<Program> backend) =>
        backend.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });

    [Theory]
    [InlineData("Production", true)]
    [InlineData("Development", false)]
    public async Task DeleteDatabase_WhenTheE2eDatabaseIsNotEnabled_ReturnsNotFoundAndDropsNothing(
        string environmentName, bool flagEnabled)
    {
        var standIn = StandInMongoClient.Build();
        using var backend = BackendFor(environmentName, flagEnabled, standIn);
        using var client = ClientFor(backend);

        var response = await client.DeleteAsync(CleanupRoute);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(standIn.DroppedDatabases);
    }

    [Fact]
    public async Task DeleteDatabase_WhenEnabled_DropsOnlyTheE2eDatabaseAndReportsSuccess()
    {
        var standIn = StandInMongoClient.Build();
        using var backend = BackendFor(Environments.Development, true, standIn);
        using var client = ClientFor(backend);

        var response = await client.DeleteAsync(CleanupRoute);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<SuccessOnly>();
        Assert.NotNull(body);
        Assert.True(body.Success);
        Assert.Equal("beacon-e2e", Assert.Single(standIn.DroppedDatabases));
    }

    [Fact]
    public async Task DeleteDatabase_WhenTheDropThrows_ReturnsServerError()
    {
        var standIn = StandInMongoClient.Build();
        standIn.DropFailure = new MongoException("Stand-in drop failure");
        using var backend = BackendFor(Environments.Development, true, standIn);
        using var client = ClientFor(backend);

        var response = await client.DeleteAsync(CleanupRoute);

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("beacon-e2e", Assert.Single(standIn.DroppedDatabases));
    }

    // Reads only `success`, so the test doesn't depend on the payload type the controller picks
    public sealed record SuccessOnly(bool Success);
}
