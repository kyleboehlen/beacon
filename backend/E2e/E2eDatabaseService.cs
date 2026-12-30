using MongoDB.Driver;

namespace E2e;

// Wipes the e2e database for Playwright's global setup and teardown (docs/adr/0003-e2e-database.md)
public class E2eDatabaseService(IHostEnvironment environment, IConfiguration configuration, IMongoClient client)
{
    public bool IsEnabled => E2eDatabase.IsEnabled(environment, configuration);

    // Only ever drops beacon-e2e, never the dev database
    public Task DropDatabase() => client.DropDatabaseAsync(E2eDatabase.E2eDatabaseName);
}
