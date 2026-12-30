using System.Reflection;
using MongoDB.Driver;

namespace backend.Tests;

// Stand-in for IMongoClient: records which databases are dropped and can be told to fail. Any other call throws, so a
// test notices if the code under test starts doing more than dropping a database. DispatchProxy needs no mocking package.
public class StandInMongoClient : DispatchProxy
{
    public List<string> DroppedDatabases { get; } = [];
    public Exception? DropFailure { get; set; }
    public IMongoClient Client { get; private set; } = null!;

    public static StandInMongoClient Build()
    {
        var client = Create<IMongoClient, StandInMongoClient>();
        var standIn = (StandInMongoClient)(object)client;
        standIn.Client = client;
        return standIn;
    }

    protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
    {
        var methodName = targetMethod?.Name;
        if (methodName != nameof(IMongoClient.DropDatabaseAsync))
        {
            throw new NotSupportedException($"The stand-in IMongoClient does not support {methodName}");
        }

        DroppedDatabases.Add(args!.OfType<string>().Single());
        return DropFailure == null ? Task.CompletedTask : Task.FromException(DropFailure);
    }
}
