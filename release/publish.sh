#!/usr/bin/env bash
# Publish the Tapumo release: collect the per-platform builds, write the
# checksums, upload every asset and make the release public.
#
# Run this on a machine that can reach github.com and has the `gh` CLI
# authenticated as a user who may write to the repository. Run
# `build-platform.sh` on each platform first; it drops the finished files in
# release/out/<platform>/.
#
# Usage:
#   release/publish.sh --tag v0.9.11 [--dry-run]
set -euo pipefail

tag=""
dry_run=0
while [ $# -gt 0 ]; do
  case "$1" in
  --tag)
    tag=${2:?Expected a tag}
    shift 2
    ;;
  --dry-run)
    dry_run=1
    shift
    ;;
  *) echo "Unknown option $1" >&2; exit 2 ;;
  esac
done

[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
  echo "Expected a tag like v0.9.11" >&2
  exit 2
}
version=${tag#v}
root=$(cd "$(dirname "$0")/.." && pwd)
out="$root/release/out"
repo=${TAPUMO_REPO:-arthurwang110505-debug/tapumo}

# The names below are what the release verification workflow looks for. Keep
# them in step with package.json's artifactName and scripts/test-release.sh.
expected=(
  "Tapumo-$version-mac-arm64.zip"
  "Tapumo-$version-mac-arm64.dmg"
  "Tapumo-$version-win-x64-Setup.exe"
  "Tapumo-$version-win-x64.zip"
  "Tapumo-$version-linux-x64.AppImage"
  "Tapumo-$version-linux-x64.tar.gz"
)
metadata=(latest-mac.yml latest.yml latest-linux.yml)

missing=0
for name in "${expected[@]}" "${metadata[@]}"; do
  if ! find "$out" -type f -name "$name" -print -quit 2>/dev/null | grep -q .; then
    echo "Missing $name" >&2
    missing=1
  fi
done
if [ "$missing" = 1 ]; then
  echo "Run release/build-platform.sh on mac, windows and linux first." >&2
  exit 1
fi

stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
for name in "${expected[@]}" "${metadata[@]}"; do
  find "$out" -type f -name "$name" -print -quit | head -1 | xargs -I{} cp -- "{}" "$stage/$name"
done

echo "== SHA-256 of the release files =="
if command -v sha256sum >/dev/null 2>&1; then
  (cd "$stage" && sha256sum "${expected[@]}" > SHA256SUMS)
else
  # macOS has no sha256sum. The release checks read "hash  name" with two
  # spaces, which is what shasum prints.
  (cd "$stage" && shasum -a 256 "${expected[@]}" > SHA256SUMS)
fi
cat "$stage/SHA256SUMS"

if [ "$dry_run" = 1 ]; then
  echo
  echo "Dry run. Files ready in $stage:"
  ls -1 "$stage"
  exit 0
fi

echo
echo "== Creating the release =="
if gh release view "$tag" --repo "$repo" >/dev/null 2>&1; then
  echo "Release $tag already exists."
else
  gh release create "$tag" --repo "$repo" \
    --title "Tapumo $version" \
    --notes-file "$root/release/RELEASE_NOTES_$tag.md" \
    --draft
fi

echo
echo "== Uploading the assets =="
gh release upload "$tag" "$stage"/* --repo "$repo" --clobber

echo
echo "== Publishing =="
gh release edit "$tag" --repo "$repo" --draft=false
echo "Tapumo $version is published: https://github.com/$repo/releases/tag/$tag"
