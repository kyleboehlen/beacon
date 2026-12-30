# e2e runs write to their own database, chosen per request

The backend side is built. The Playwright side (sending the header, the global setup and teardown that call the cleanup route, and the check that a save lands in `beacon-e2e`) arrives with PR D of #137, which removes this note.

Playwright runs against the same `backend-dev` as the person developing, so without care its saves would land among their dev data. Instead, when `E2E_DATABASE_ENABLED` is true and the environment isn't Production, a request carrying the `X-Beacon-E2E` header uses the `beacon-e2e` database, and every other request uses `beacon`. Playwright sends the header on every request, and each run wipes `beacon-e2e` at its start and end, so dev data is never touched and every run starts empty.

The choice is made in one place, the `IMongoDatabase` factory in `Program.cs`, through `E2e/E2eDatabase.cs`. Services and domain models don't change, and every collection added later is covered without anyone having to opt in.

Production always refuses, even with the flag set, so a stray environment variable can't send real saves to another database. Only the develop compose sets the flag.

## The cleanup route

`DELETE /api/E2e/Database` drops `beacon-e2e` and nothing else; it never takes a database name. Only Playwright's global setup and global teardown call it, and the run fails unless it answers 200.

- **404** when the e2e database isn't enabled, with ASP.NET's standard not-found body and no `BeaconResponse`. This is the one exception to ADR 0004's rule that every answer is a `BeaconResponse`: where the e2e database is off, the route acts as if it doesn't exist.
- **200** with `success: true` once `beacon-e2e` is dropped. Dropping a database that doesn't exist also succeeds.
- **500** if the drop fails. It isn't caught: a failed drop is a crash, so there is no `BeaconResponse` body (ADR 0004).

## Considered Options

- **Mark e2e records with a field and delete them afterwards**: rejected. Every domain model would carry a test-only field, every new collection would have to remember it, and a missed delete would leave test data among real data.
- **A second backend and database just for e2e**: rejected. Another backend container per dev slot to build, start and keep in step, for what the header already gives.
- **Clean up after each test through the normal API**: rejected. It only works for data the API can delete, and a failed run leaves data behind in `beacon`.

## Consequences

- Anything that can reach a backend with the flag on can read, write and drop `beacon-e2e`: the cleanup route has no caller check. That is only the develop stack, which runs on our own hardware.
- The header must survive the Vite proxy between Playwright and the backend, so a Playwright test checks that a real save lands in `beacon-e2e`.
- Work outside a request (no `HttpContext`) always uses `beacon`.
- A flag value other than `true` or `false` counts as off, rather than failing every request.
- Running Playwright against preview later means setting the flag on preview, not changing code.
