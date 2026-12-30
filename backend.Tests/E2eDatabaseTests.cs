using E2e;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Hosting.Internal;

namespace backend.Tests;

public class E2eDatabaseTests
{
    private static IHostEnvironment EnvironmentNamed(string environmentName) =>
        new HostingEnvironment { EnvironmentName = environmentName };

    private static IConfiguration ConfigurationWithFlag(bool? flagEnabled) =>
        ConfigurationWithFlagValue(flagEnabled.HasValue ? (flagEnabled.Value ? "true" : "false") : null);

    private static IConfiguration ConfigurationWithFlagValue(string? flagValue)
    {
        var values = new Dictionary<string, string?>();
        if (flagValue is not null)
        {
            values["E2E_DATABASE_ENABLED"] = flagValue;
        }

        return new ConfigurationBuilder().AddInMemoryCollection(values).Build();
    }

    private static HttpContext Request(bool sendsHeader)
    {
        var context = new DefaultHttpContext();
        if (sendsHeader)
        {
            context.Request.Headers["X-Beacon-E2E"] = "true";
        }

        return context;
    }

    [Theory]
    [InlineData("Development", true, true)]
    [InlineData("Preview", true, true)]
    [InlineData("Production", true, false)]
    [InlineData("Development", false, false)]
    [InlineData("Development", null, false)]
    public void IsEnabled_OnlyWithTheFlagOutsideProduction(string environmentName, bool? flagEnabled, bool expected)
    {
        var enabled = E2eDatabase.IsEnabled(EnvironmentNamed(environmentName), ConfigurationWithFlag(flagEnabled));

        Assert.Equal(expected, enabled);
    }

    // Read on every request, so a value that isn't true or false must not throw and fail every API call
    [Theory]
    [InlineData("1")]
    [InlineData("yes")]
    public void IsEnabled_FlagValueThatIsNotTrueOrFalse_IsOff(string flagValue)
    {
        var enabled = E2eDatabase.IsEnabled(
            EnvironmentNamed(Environments.Development), ConfigurationWithFlagValue(flagValue));

        Assert.False(enabled);
    }

    [Theory]
    [InlineData("Development", false, true, "beacon")]
    [InlineData("Production", true, true, "beacon")]
    [InlineData("Development", true, false, "beacon")]
    [InlineData("Development", true, true, "beacon-e2e")]
    [InlineData("Preview", true, true, "beacon-e2e")]
    public void DatabaseNameFor_UsesTheE2eDatabaseOnlyWhenEnabledAndAsked(
        string environmentName, bool flagEnabled, bool sendsHeader, string expectedDatabaseName)
    {
        var databaseName = E2eDatabase.DatabaseNameFor(
            EnvironmentNamed(environmentName), ConfigurationWithFlag(flagEnabled), Request(sendsHeader));

        Assert.Equal(expectedDatabaseName, databaseName);
    }

    [Fact]
    public void DatabaseNameFor_NoRequest_UsesTheDevDatabase()
    {
        var databaseName = E2eDatabase.DatabaseNameFor(
            EnvironmentNamed(Environments.Development), ConfigurationWithFlag(true), null);

        Assert.Equal("beacon", databaseName);
    }
}
