#!/bin/sh
# Builds the mounted backend inside the container, then regenerates every TypeScript type from that build.
set -eu

dotnet build backend.csproj -c Debug -o bin/typegen -v quiet -nologo
rm -f /typegen/generated/*.ts
exec /root/.dotnet/tools/dotnet-typegen generate --config-path typegen-docker.config.json
