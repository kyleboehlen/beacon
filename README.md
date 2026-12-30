# B.E.A.C.O.N. - Battlefield Economy And Combat Operations Network

BEACON streamlines bookkeeping, battles, and tech trees for Space Empires 4X (SE4X) by GMT Games. This project addresses
the game's primary pain point: complex bookkeeping.

## Architecture Overview

BEACON uses a modern, containerized architecture with separate frontend and backend services. The application supports
three environments: development, preview, and production.

## Technology Stack

### Frontend

Web app for Chrome (touchscreen friendly) that runs against the hosted backend, built with Feature Sliced Design. Offline play is post-MVP (#98).

- **TypeScript** - Type-safe JavaScript
- **pnpm** - Fast, disk space efficient package manager
- **Vue 3** with Composition API
- **Tailwind CSS** - Utility-first styling framework
- **Pinia** - State management
- **Vitest** - Unit testing framework
- **Playwright** - End-to-end testing, required for done and run once (not in watch mode) in the `beacon-playwright`
  container (`docker compose -f beacon-infra/docker-compose-develop.yml up playwright`, see
  `.agents/commands/playwright.md`)
- **Storybook** - Component development environment
- **ESLint & Prettier** - Code linting and formatting
- **Preline UI** - Tailwind component templates and UI plugins
- **Floating UI** - Positions the shared `Tooltip`'s popup
- **Iconify** - SVGs and icon sets

### Backend

- **.NET Core API** with C# controllers (see ProjectStructure.md)
- **Scalar UI** - OpenAPI documentation and testing interface
- **xUnit** - Unit testing framework

### Infrastructure

**Development & Local:**

- MongoDB for data persistence
- MailPit for email testing
- Docker Compose for orchestration

**Preview & Production:**

- MongoDB Atlas for data persistence
- MailGun for email delivery
- Cloudflare Workers (static assets) for frontend hosting at `beaconconsole.net`, deployed with `pnpm run deploy` (`frontend/wrangler.jsonc`)
- Azure Container Apps for the backend at `backend.beaconconsole.net`, deployed with `backend/deploy.sh`

## Accessibility

BEACON is built with accessibility in mind to ensure the application is usable by all players, including those using
assistive technologies.

### Frontend Accessibility Features

- **Semantic HTML** - Proper use of HTML elements and ARIA attributes
- **Keyboard Navigation** - Full keyboard accessibility for all interactive elements
- **Screen Reader Support** - Compatible with NVDA, JAWS, and VoiceOver
- **Color Contrast** - Tailwind CSS classes ensure WCAG 2.1 AA compliance
- **Focus Management** - Clear visual focus indicators and logical tab order
- **Supported Screens** - See "Supported Screens" in `.aiassistant/rules/in-person-play-notes.md`

### Accessibility Testing

- **Unit Tests** - Vitest tests include accessibility assertions and checks

### Accessibility Guidelines

When contributing to the frontend:

- Use semantic HTML elements (`<button>`, `<nav>`, `<main>`, etc.)
- Provide descriptive `alt` text for images and icons
- Use ARIA labels and descriptions where appropriate
- Maintain logical heading hierarchy (h1 → h2 → h3)
- Include vitest accessibility tests for new components and features

## Development Setup

### Prerequisites

- Docker Desktop (or Docker in WSL)
- JetBrains Rider/WebStorm (recommended)
- `jq`, for the Claude Code hook in `.claude/settings.json` that gates commits and pushes (see "Git" in `CLAUDE.md`).
  macOS ships it; elsewhere, install it with your package manager.

### Getting Started

1. Clone the repository
2. Generate the compose `.env` after cloning, and again after every pull of `master` (a pull can change
   `beacon-infra/build.env` or the settings `worktree.sh` writes). Rider's compose run configurations do this for you:
   ```bash
   .agents/scripts/worktree.sh env
   ```
   `beacon-infra/.env` is gitignored and generated per checkout (`docs/adr/0002-per-checkout-compose-env.md`).
   Without it every compose command fails with "run .agents/scripts/worktree.sh env".
3. Copy frontend environment configuration:
   ```bash
   cp frontend/.env.develop.sample frontend/.env.develop
   ```
4. Need to install dependencies for the frontend in order for intellisense to work properly:
   ```bash
   pnpm i
   ``` 
5. Start the development environment:
   ```bash
   docker compose -f beacon-infra/docker-compose-develop.yml up --build
   ```

Note: this will also use TypeGen to put the generated types in `frontend/src/shared/models/generated/`. TypeGen builds the
backend inside its own container and replaces every generated `.ts` file each run, so its output depends only on the
checked-out code, not on a local build.

The .NET version for every Docker image is set once, as `DOTNET_VERSION` in the committed `beacon-infra/build.env`.
When upgrading .NET, change it there and run `.agents/scripts/worktree.sh env`, plus `global.json` (root and `backend/`)
and the `TargetFramework` in both `.csproj` files. `docker-build-and-push.sh` reads it from `build.env` directly.

Or alternatively just run the `(Develop) Compose` Rider configuration, this starts the frontend and all the other<br>
services.<br>
The `(Develop) Compose`, `(Preview) Compose` and `(Deploy) Compose` configurations all run the shared
`(Setup) Compose env` configuration first (`.agents/scripts/worktree.sh env`), so the compose `.env` is always current
when starting from Rider.<br>
The `backend/Dockerfile` Rider configuration will build the backend and run it in a debuggable mode.

### Available Services

These are the main checkout's ports. To run a second stack for another branch side by side, see
[Dev worktrees (slots)](docs/worktrees.md); `.agents/scripts/worktree.sh status` lists every checkout's URLs.

| Service           | URL                               | Description                                  |
|-------------------|-----------------------------------|----------------------------------------------|
| Frontend          | http://localhost:5173             | Main application                             |
| Storybook         | http://localhost:6006             | Component library                            |
| API               | http://localhost:5002             | Backend services                             |
| API Documentation | http://localhost:5002/scalar/     | Scalar UI                                    |
| Email Testing     | http://localhost:8025             | MailPit interface                            |
| Database          | http://localhost:27017            | MongoDB (Connect via DataGrip or equivalent) |
| Front-end Tests   | N/A, see container logs           | Vitest + vue-tsc type-check                  |
| Type Generation   | N/A, container will run and quit  | TypeGen                                      |
| Back-end Tests    | N/A, see container logs           | xUnit                                        |
| API HTTP Tests    | N/A, see container logs           | http runner acceptance tests                 |

### Development Notes

***
IF YOU HAVE AN ISSUE WITH THE DOCKER CONTAINERS START BY DELETING THE CONTAINER IMAGE AND VOLUME, IT WILL SOLVE MOST
ISSUES.
***

- Frontend supports hot reload for rapid development
- The dev frontend calls the API at `/api` on its own origin, and Vite proxies it to `backend-dev`, so dev has no CORS.
  `backend-dev` only resolves inside the compose network, so `pnpm dev` run on the host has no backend
- Unit tests run with hot reload - view results in the beacon-vitest and beacon-xunit Docker container consoles. The
  beacon-vitest console also shows the vue-tsc type-check, which fails the deploy build on any type error
- API debugging available through Rider with fast rebuild capabilities
- API HTTP acceptance tests will run once in a container when running either the dev or preview compose. Re-run the container to run them again
- MongoDB container provides local data persistence
- Playwright e2e tests don't run with the rest of the stack (compose profile `e2e`). With the stack up, run them with
  `docker compose -f beacon-infra/docker-compose-develop.yml up playwright` (Chromium only)

## Preview Environment

The preview environment simulates production conditions for integration testing:

- Uses production builds (`vite build` and `vite preview`)
- MongoDB Atlas free test connection instead of local MongoDB (you need fill out the connection string in the
  backend<br>
- for the MongoDB Atlas instance you want to connect to. Use .env.sample)
- MailGun integration for email delivery (Any SMTP service *should* work. Be sure to fill out the .env file).
- More accurate performance testing

Docker compose is not good at depends_on and sometimes you may need to run the preview config twice for builds to
work<br>
properly.

Start preview environment:

```bash
docker compose -f beacon-infra/docker-compose-preview.yml up --build
```

Make sure that the `.env.preview` configuration exists for the frontend

## Production Deployment

### Frontend

Deployed by hand to Cloudflare Workers (static assets, `frontend/wrangler.jsonc`). The deploy compose's
`frontend-deploy` service runs `pnpm run deploy`, which checks the env, runs the tests, builds and runs
`wrangler deploy`.

1. Copy `frontend/.env.sample` to `frontend/.env.deploy` (gitignored) and fill it in
2. Set `CLOUDFLARE_API_TOKEN` (an Account API Token, e.g. from the "Edit Cloudflare Workers" template) **and**
   `CLOUDFLARE_ACCOUNT_ID`. Wrangler needs both for an Account API Token; without the account ID it fails with
   `Authentication failed [code: 9106]` on `/memberships`. The deploy checks both are set before doing anything else.
3. Deploy with the `(Deploy) Compose` JetBrains run configuration, which runs the backend build-and-push first (see
   the Backend deploy section below). To deploy from a terminal instead, run both steps yourself, in this order:
   ```bash
   ./docker-build-and-push.sh
   docker compose -f beacon-infra/docker-compose-deploy.yml up --build
   ```
   The compose command alone deploys both halves, but its backend uses whatever image was last pushed, without
   running the backend tests.

The deploy compose runs TypeGen first, and the frontend deploy waits for it to finish successfully.

The deploy runs `vitest run`, then the type-check and build, and only then `wrangler deploy`. A failing test or type
error stops the deploy.

### Database

Theoretically you could host MongoDB anywhere. We're using MongoDB Atlas. There is a free cluster for preview, and
a <br>
flex cluster for production. The users are scoped to the cluster, and you can get the connection string from the Atlas
UI.<br>

You will also need to make sure that the IP whitelisting is set up to allow access from your deployment environment.<br>

### Backend

Run the `(Deploy) Compose` JetBrains run configuration (the same one as the frontend). Before it starts, its
before-launch steps run the shared `(Setup) Compose env` run configuration (which writes the compose `.env`), then the
shared `(Deploy) Build and push backend` run configuration, which runs `./docker-build-and-push.sh` from the repo root:

1. It runs the backend tests in a throwaway .NET SDK container. A failure stops the whole deploy before anything is
   built or pushed.
2. It logs in to Docker Hub, builds and pushes the backend image, and writes the new image tag to `BEACON_IMAGE` in
   `backend/.env.deploy`.
3. `(Deploy) Compose` then starts, and its `backend-deploy` container runs the az cli deployment commands with the
   image from `BEACON_IMAGE`.

All of these run configurations live in `.run/` so they're shared through git. Don't replace the before-launch steps
with a Rider External Tool: those are stored in personal IDE settings, and a lost External Tool once silently removed
the build-and-push step, so deploys reused a months-old image. Without a run of `docker-build-and-push.sh`, the deploy
uses whatever image was last pushed (`BEACON_IMAGE`, or `kboehlen/beacon-backend:latest` when it isn't set).

There are a couple of pre-requisites:

1. Make sure you have Docker cli on your local machine. Copy `backend/.env.dockerhub.sample` to `backend/.env.dockerhub`
   (gitignored) and fill in your Docker Hub username and a personal access token with Read & Write scope. The script
   logs in with it before pushing.
2. The resource group needs to be created in Azure, along with the container app environment, in location eastus2.
   The<br>
   reason for this is that the MongoDB Atlas clusters are in eastus2.
3. You need a service principal with contributor access to the resource group. You can create one with the following
   command<br>

```bash
az ad sp create-for-rbac --name "beacon-prod-sp-eastus2" --role contributor --scopes "/subscriptions/3ad1253a-fbd0-49f9-a88d-0df126c2c2a3/resourceGroups/beacon-prod-rg-eastus2"
```

4. You need to copy .env.deploy.sample in the backend directory to .env.deploy, and fill out the values.<br>
5. Using the custom domain requires setting up a CNAME or A record along with a TXT record for custom domain
   verification.<br>
   In our case, this needs to be done on Cloudflare. You also need to make sure there is a managed SSL certificate in
   Azure<br>
   that matches the custom domain.

NOTE: After deployment it is possible your egress IP address will change, this is because we're too cheap to pay for
a <br>
static IP or NAT gateway. If this happens you will need to update the IP whitelist in MongoDB Atlas. The egress IP
will <br>
be listed in the json returned during the "Deploying to Azure Container Apps..." step of the deployment process in
the <br>
deployment container logs. You should also add this to Mailgun for extra security.

If you need to make changes to the infrastructure, it's best to make those changes in the deploy.sh script.

## IDE Integration

This project is optimized for JetBrains IDEs (Rider/WebStorm) and includes:

- Pre-configured run/debug configurations
- HTTP runner files for API acceptance testing
- Linting and formatting configurations
- Docker Compose integration