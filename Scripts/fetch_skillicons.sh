#!/usr/bin/env bash
# Downloads the skillicons.dev tiles the README uses and stores them in assets/icons/,
# so the profile no longer depends on skillicons.dev being reachable through GitHub's
# image proxy (camo). Long multi-icon URLs were failing there and rendered as alt text.
#
# Usage:  ./Scripts/fetch_skillicons.sh
# Output: assets/icons/<id>.svg  (dark theme tiles)
# Needs only bash and curl. Safe to re-run: every file is rewritten.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/assets/icons"
mkdir -p "$OUT"

IDS="python pytorch tensorflow opencv sklearn fastapi flask java mysql sqlite
react vite ts html css flutter dart gradle unity cs
docker githubactions aws azure gcp linux git github raspberrypi vscode figma"

for id in $IDS; do
  tmp="$(mktemp)"
  curl -fsSL --max-time 30 "https://skillicons.dev/icons?i=${id}&theme=dark" -o "$tmp"
  grep -q "<svg" "$tmp" || { echo "FAILED  $id" >&2; rm -f "$tmp"; exit 1; }
  mv "$tmp" "$OUT/${id}.svg"
  echo "ok      $id"
done
