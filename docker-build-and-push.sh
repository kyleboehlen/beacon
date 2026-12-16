#!/bin/bash
# docker-build-and-push.sh
set -euo pipefail
cd "$(dirname "$0")"

# Same rule as the deploy compose file, checked before anything is pushed: only the main checkout's .env sets it
if ! grep -q '^BEACON_MAIN_PROJECT=' beacon-infra/.env 2>/dev/null; then
    echo "❌ Deploy runs only from the main checkout; there, run .agents/scripts/worktree.sh env. Nothing was built or pushed."
    exit 1
fi

# Read from the committed build.env, not the generated .env; exported so the compose run below has it too
DOTNET_VERSION=$(grep '^DOTNET_VERSION=' beacon-infra/build.env | cut -d= -f2 || true)
if [ -z "$DOTNET_VERSION" ]; then
    echo "❌ DOTNET_VERSION is missing from beacon-infra/build.env"
    exit 1
fi
export DOTNET_VERSION

echo "🧪 Running backend tests (.NET $DOTNET_VERSION)..."
if ! docker compose -f beacon-infra/docker-compose-develop.yml run --rm --no-deps backend-test dotnet test; then
    echo "❌ Backend tests failed. Nothing was built or pushed."
    exit 1
fi

DOCKER_HUB_ENV_FILE=backend/.env.dockerhub
if [ ! -f "$DOCKER_HUB_ENV_FILE" ]; then
    echo "❌ $DOCKER_HUB_ENV_FILE is missing. Copy backend/.env.dockerhub.sample and fill it in."
    exit 1
fi
DOCKER_HUB_USERNAME=$(grep '^DOCKER_HUB_USERNAME=' "$DOCKER_HUB_ENV_FILE" | cut -d= -f2- || true)
DOCKER_HUB_TOKEN=$(grep '^DOCKER_HUB_TOKEN=' "$DOCKER_HUB_ENV_FILE" | cut -d= -f2- || true)
if [ -z "$DOCKER_HUB_USERNAME" ] || [ -z "$DOCKER_HUB_TOKEN" ]; then
    echo "❌ DOCKER_HUB_USERNAME and DOCKER_HUB_TOKEN must both be set in $DOCKER_HUB_ENV_FILE"
    exit 1
fi

echo "🔑 Logging in to Docker Hub as $DOCKER_HUB_USERNAME..."
if ! printf '%s' "$DOCKER_HUB_TOKEN" | docker login --username "$DOCKER_HUB_USERNAME" --password-stdin >/dev/null; then
    echo "❌ Docker Hub login failed. Check DOCKER_HUB_TOKEN in $DOCKER_HUB_ENV_FILE (it may have expired)."
    exit 1
fi
unset DOCKER_HUB_TOKEN

# Get current timestamp for unique tag
VERSION=$(date +%Y%m%d%H%M%S)
IMAGE_TAG="kboehlen/beacon-backend:$VERSION"

echo "🔨 Building image: $IMAGE_TAG"

# Build with unique tag
docker build --platform linux/amd64 --build-arg DOTNET_VERSION="$DOTNET_VERSION" -t "$IMAGE_TAG" ./backend --no-cache

# Also tag as latest
docker tag $IMAGE_TAG kboehlen/beacon-backend:latest

# Push both tags
docker push $IMAGE_TAG
docker push kboehlen/beacon-backend:latest

echo "📤 Pushed: $IMAGE_TAG"

# Write/update BEACON_IMAGE in .env.deploy
if grep -q "^BEACON_IMAGE=" ./backend/.env.deploy; then
    # Update existing line
    sed -i.bak "s|^BEACON_IMAGE=.*|BEACON_IMAGE=$IMAGE_TAG|" ./backend/.env.deploy
else
    # Add new line, after a newline if the file doesn't end with one (otherwise it joins the last line)
    if [ -s ./backend/.env.deploy ] && [ -n "$(tail -c 1 ./backend/.env.deploy)" ]; then
        echo >> ./backend/.env.deploy
    fi
    echo "BEACON_IMAGE=$IMAGE_TAG" >> ./backend/.env.deploy
fi

echo "✅ Updated .env.deploy with image: $IMAGE_TAG"