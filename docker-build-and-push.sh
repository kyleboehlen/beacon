#!/bin/bash
# docker-build-and-push.sh
set -euo pipefail
cd "$(dirname "$0")"

DOTNET_VERSION=$(grep '^DOTNET_VERSION=' beacon-infra/.env | cut -d= -f2)
if [ -z "$DOTNET_VERSION" ]; then
    echo "❌ DOTNET_VERSION is missing from beacon-infra/.env"
    exit 1
fi

echo "🧪 Running backend tests (.NET $DOTNET_VERSION)..."
if ! docker run --rm \
    -v "$PWD/backend:/src/backend" \
    -v "$PWD/backend.Tests:/src/backend.Tests" \
    -v /src/backend/bin -v /src/backend/obj \
    -v /src/backend.Tests/bin -v /src/backend.Tests/obj \
    -w /src/backend.Tests \
    "mcr.microsoft.com/dotnet/sdk:$DOTNET_VERSION-alpine" \
    dotnet test; then
    echo "❌ Backend tests failed. Nothing was built or pushed."
    exit 1
fi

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
if grep -q "BEACON_IMAGE=" ./backend/.env.deploy; then
    # Update existing line
    sed -i.bak "s|BEACON_IMAGE=.*|BEACON_IMAGE=$IMAGE_TAG|" ./backend/.env.deploy
else
    # Add new line
    echo "BEACON_IMAGE=$IMAGE_TAG" >> ./backend/.env.deploy
fi

echo "✅ Updated .env.deploy with image: $IMAGE_TAG"