namespace E2e;

// Playwright's requests use their own database so e2e runs never touch dev data (docs/adr/0003-e2e-database.md)
public static class E2eDatabase
{
    public const string FlagName = "E2E_DATABASE_ENABLED";
    public const string HeaderName = "X-Beacon-E2E";
    public const string DefaultDatabaseName = "beacon";
    public const string E2eDatabaseName = "beacon-e2e";

    public static bool IsEnabled(IHostEnvironment environment, IConfiguration configuration) =>
        !environment.IsProduction() && bool.TryParse(configuration[FlagName], out var enabled) && enabled;

    public static string DatabaseNameFor(IHostEnvironment environment, IConfiguration configuration,
        HttpContext? httpContext)
    {
        var headerSent = httpContext?.Request.Headers.ContainsKey(HeaderName) ?? false;

        return headerSent && IsEnabled(environment, configuration) ? E2eDatabaseName : DefaultDatabaseName;
    }
}
