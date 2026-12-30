# Backend Project Structure

```
Project/
├── Common/
│   └── Models/              ← shared enums/types imported by multiple features, and the API error types services and controllers share
├── Controllers/
│   └── {feature}/
│       ├── Requests/
│       └── Responses/
├── Features/
│   └── {feature}/
│       ├── Models/
│       ├── Services/
│       ├── Events/
│       └── Repositories/
├── E2e/
│   ├── E2eDatabase.cs        ← which database a request uses: beacon, or beacon-e2e for Playwright runs
│   └── E2eDatabaseService.cs ← drops beacon-e2e for the cleanup route
├── Logging/
│   │── LoggingCodes.cs
│   │── LoggingCodes.md
│   └── LoggingService.cs
├── Email/
│   │── EmailService.cs
│   └── Templates
├── SignalR/
│   ├── Hubs/
│   ├── Clients/
│   └── Groups/
└── Reporting/
    ├── Models/
    ├── Services/
    └── Generators/
```

## Game as Orchestrator

`Features/Game/` is the central domain aggregate — the backend equivalent of the `_game` orchestrator store in the frontend. `Features/Game/Models/Game.cs` is permitted to import and embed models from other features (e.g., `RulesConfig` from `Features.Rules.Models`). This is an intentional exception to the cross-feature model dependency rule: Game owns a snapshot of its rules configuration at session start, which is the correct domain model for a board game where rules are fixed once play begins.

Other features must not import from each other directly.

## E2e

`E2e/` holds test infrastructure, not a feature: it has no domain models and no service that features call, so it sits at the root next to the other cross-cutting folders instead of under `Features/`. `E2eDatabase` decides whether the e2e database is enabled (`E2E_DATABASE_ENABLED` is true and the environment isn't Production) and which database a request gets: `beacon-e2e` when it's enabled and the request carries `X-Beacon-E2E`, otherwise `beacon`. The `IMongoDatabase` factory in `Program.cs` asks it on every request, so features and services never know which database they use. `E2eDatabaseService` drops `beacon-e2e` for the route in `Controllers/E2e/`, which wipes it between Playwright runs; that controller has no `Features/` folder because `E2e/` isn't a feature. Why: `docs/adr/0003-e2e-database.md`.
