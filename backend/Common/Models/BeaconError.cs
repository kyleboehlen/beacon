using TypeGen.Core.TypeAnnotations;

namespace Common.Models;

// Lives in Common/ so services can describe why they reject a request without importing from Controllers/.
[ExportTsInterface]
public class BeaconError
{
    public required ErrorCode Code { get; set; }
    public required string Message { get; set; }
}
