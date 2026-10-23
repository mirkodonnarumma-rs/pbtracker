#!/usr/bin/env bash
# Builds the React app and copies dist/ into the iOS target's bundled resources.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
rm -rf ios/Sources/GymBro/web
cp -R dist ios/Sources/GymBro/web
