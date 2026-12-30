#!/usr/bin/env bash
# Build Tapumo for this machine and collect the release files.
#
# Run it once on a Mac, once on Windows and once on Linux. Each run leaves the
# finished files in release/out/<platform>/ so release/publish.sh can gather
# them. The speech and vision servers are compiled for the machine you run it
# on, so the three runs cannot replace each other.
#
# Signing:
#   macOS    set APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID, or
#            CSC_LINK and CSC_KEY_PASSWORD for a Developer ID identity.
#   Windows  set CSC_LINK to the .pfx and CSC_KEY_PASSWORD to its password.
#
# Usage:
#   release/build-platform.sh
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

version=$(node -p 'require("./package.json").version')
case "$(uname -s)" in
Darwin)
  platform=mac
  npm run dist -- --publish never --mac --x64 --arm64
  ;;
MINGW* | MSYS* | CYGWIN*)
  platform=win
  npm run dist -- --publish never --win --x64
  ;;
Linux)
  platform=linux
  npm run dist:linux
  ;;
*)
  echo "Unsupported system $(uname -s)" >&2
  exit 1
  ;;
esac

dest="$root/release/out/$platform"
mkdir -p "$dest"
find "$root/dist" -maxdepth 1 -type f -name "Tapumo-$version-*" -exec cp -- {} "$dest/" \;
for metadata in latest-mac.yml latest.yml latest-linux.yml; do
  [ -f "$root/dist/$metadata" ] && cp -- "$root/dist/$metadata" "$dest/"
done

echo
echo "Files for $platform:"
ls -1 "$dest"
