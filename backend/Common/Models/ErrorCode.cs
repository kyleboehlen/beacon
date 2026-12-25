using System.Text.Json.Serialization;
using TypeGen.Core.TypeAnnotations;

namespace Common.Models;

// Why the API rejected a request. Sent by name ("RulesConfigNotFound"), so the order here has no meaning.
// Add a code only together with an endpoint that returns it.
[ExportTsEnum]
[TsStringInitializers]
[JsonConverter(typeof(JsonStringEnumConverter<ErrorCode>))]
public enum ErrorCode
{
    InvalidRequest,
    RulesConfigNotFound,
    RuleNotSupported,
    RuleRelationshipViolated
}
