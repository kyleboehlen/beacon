using Common.Models;
using Controllers.Rules.Requests;
using Controllers.Rules.Responses;
using Features.Rules.Services;
using Microsoft.AspNetCore.Mvc;
using Features.Rules.Models;

namespace Controllers.Rules;

[ApiController]
[Route("api/[controller]")]
public class RulesController(RulesService rulesService) : ControllerBase
{
    [HttpGet("HydrateRulesConfig")]
    public BeaconResponse<HydrateRulesConfigResponse> HydrateRulesConfig()
    {
        var defaultRulesConfig = RulesService.GetDefaultRulesConfig();
        return new BeaconResponse<HydrateRulesConfigResponse>()
        {
            Success = true,
            Payload = new HydrateRulesConfigResponse { DefaultRulesConfig = defaultRulesConfig }
        };
    }

    // TODO: Add authentication and authorization guards
    [HttpPost("CreateRulesConfig")]
    public async Task<BeaconResponse<CreateRulesConfigResponse>> CreateRulesConfig(
        [FromBody] SaveRulesConfigRequest request)
    {
        try
        {
            var created = await rulesService.CreateRulesConfig(request.RulesConfig);
            return new BeaconResponse<CreateRulesConfigResponse>
            {
                Success = true,
                Payload = new CreateRulesConfigResponse { RulesConfig = created }
            };
        }
        catch (BeaconException exception)
        {
            return new BeaconResponse<CreateRulesConfigResponse>
            {
                Success = false,
                Payload = null!,
                Errors = exception.Errors
            };
        }
    }

    // TODO: Auth
    [HttpGet("GetRulesConfig/{id}")]
    public async Task<BeaconResponse<GetRulesConfigResponse>> GetRulesConfig(string id)
    {
        var rulesConfig = await rulesService.GetRulesConfigById(id);

        if (rulesConfig == null)
        {
            return new BeaconResponse<GetRulesConfigResponse>()
            {
                Success = false,
                Payload = new GetRulesConfigResponse { RulesConfig = null! },
                Errors = [RulesConfigNotFound(id)]
            };
        }

        return new BeaconResponse<GetRulesConfigResponse>()
        {
            Success = true,
            Payload = new GetRulesConfigResponse { RulesConfig = rulesConfig }
        };
    }

    // TODO: Add authentication and authorization guards
    [HttpPut("UpdateRulesConfig/{id}")]
    public async Task<BeaconResponse<UpdateRulesConfigResponse>> UpdateRulesConfig(
        string id,
        [FromBody] SaveRulesConfigRequest request)
    {
        try
        {
            var rulesConfig = await rulesService.UpdateRulesConfig(id, request.RulesConfig);

            if (rulesConfig == null)
                return new BeaconResponse<UpdateRulesConfigResponse>
                {
                    Success = false,
                    Payload = null!,
                    Errors = [RulesConfigNotFound(id)]
                };

            return new BeaconResponse<UpdateRulesConfigResponse>
            {
                Success = true,
                Payload = new UpdateRulesConfigResponse { RulesConfig = rulesConfig }
            };
        }
        catch (BeaconException exception)
        {
            return new BeaconResponse<UpdateRulesConfigResponse>
            {
                Success = false,
                Payload = null!,
                Errors = exception.Errors
            };
        }
    }

    // TODO: Add authentication and authorization guards
    [HttpDelete("DeleteRulesConfig/{id}")]
    public async Task<BeaconResponse<DeleteRulesConfigResponse>> DeleteRulesConfig(string id)
    {
        var deleted = await rulesService.DeleteRulesConfig(id);
        return new BeaconResponse<DeleteRulesConfigResponse>()
        {
            Success = deleted,
            Payload = new DeleteRulesConfigResponse { Deleted = deleted },
            Errors = deleted ? null : [RulesConfigNotFound(id)]
        };
    }

    private static BeaconError RulesConfigNotFound(string id) => new()
    {
        Code = ErrorCode.RulesConfigNotFound,
        Message = $"No rules template found with id {id}"
    };
}