# HTTP API Tests

This directory contains JetBrains HTTP Client files for testing API endpoints.

## Usage

### In Rider

**Run individual tests:**
1. Open any `.http` file
2. Select an environment from the dropdown (`dev`, `preview` or `production`; see [Environments](#environments))
3. Click the green play button next to any request
4. View response and test results in the tool window

**Run all tests at once:**
1. Open `run-all.http`
2. Select environment from dropdown
3. Click "Run All Requests in File"

OR

1. Right-click on the `Http` directory
2. Select "Run All HTTP Requests in Directory"

### From Command Line

**Using Docker (Recommended):**
```bash
# From the beacon-infra directory
cd beacon-infra

# Run HTTP tests against the dev environment (container beacon-http-test-dev, env docker-dev)
docker compose -f docker-compose-develop.yml up http-test

# Rebuild the backend-dev image first (only needed after a backend Dockerfile change; dotnet watch reloads code, but a .csproj change needs a restart: .agents/commands/http-tests.md)
docker compose -f docker-compose-develop.yml up --build http-test

# Run HTTP tests against the preview environment (container beacon-http-test-preview, env docker-preview)
docker compose -f docker-compose-preview.yml up http-test
```

Both `http-test` services run `run-all.http`.

**Using ijhttp CLI directly:**
```bash
# Install the HTTP Client CLI (if not already installed)
# https://www.jetbrains.com/help/idea/http-client-cli.html

# From backend/Http, run all tests against a backend on the host
cd backend/Http
ijhttp --env-file http-client.env.json --env dev run-all.http

# Run a single file with verbose logging
ijhttp --env-file http-client.env.json --env dev --log-level VERBOSE health-check.http
```

## Environments

The `http-client.env.json` file defines these environments:
- `dev` - For local development, points to `http://localhost:5002`
- `docker-dev` - For running tests inside Docker containers (dev), points to `http://backend-dev:8080`
- `preview` - For preview environment, points to `http://localhost:5003`
- `docker-preview` - For running tests inside Docker containers (preview), points to `http://backend-preview:8080`
- `production` - For production, points to the backend at `https://backend.beaconconsole.net` (`beaconconsole.net`
  itself is the frontend)

`.agents/scripts/worktree.sh env` also writes a gitignored `http-client.private.env.json` that overrides `dev`'s
`baseUrl` with this checkout's backend port: `5002` in the main checkout, a slot's own port in a dev worktree (see
`docs/worktrees.md`). Rider picks it up automatically. With the ijhttp CLI, add
`--private-env-file http-client.private.env.json`.

## Adding New Tests

1. Create a new `.http` file or add to an existing one
2. Use `{{baseUrl}}` for the base URL (defined in `http-client.env.json`)
3. Add test assertions using the `> {% %}` blocks
4. If creating a new `.http` file please add it to `run-all.http`

Example:
```http
### My New Endpoint
GET {{baseUrl}}/api/my-endpoint
Accept: application/json

> {%
    client.test("Returns 200", function() {
        client.assert(response.status === 200);
    });
%}
```
