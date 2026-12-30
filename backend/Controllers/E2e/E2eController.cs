using E2e;
using Microsoft.AspNetCore.Mvc;

namespace Controllers.E2e;

// Wipes the e2e database for Playwright's global setup and teardown. Not found unless the e2e database is enabled
// (docs/adr/0003-e2e-database.md)
[ApiController]
[Route("api/[controller]")]
public class E2eController(E2eDatabaseService e2eDatabaseService) : ControllerBase
{
    [HttpDelete("Database")]
    public async Task<ActionResult<BeaconResponse<object?>>> DeleteDatabase()
    {
        if (!e2eDatabaseService.IsEnabled)
        {
            return NotFound();
        }

        // A failed drop isn't caught: it's a crash, so the client gets a 500 (docs/adr/0004-coded-errors-in-beacon-response.md)
        await e2eDatabaseService.DropDatabase();

        return new BeaconResponse<object?> { Success = true, Payload = null };
    }
}
