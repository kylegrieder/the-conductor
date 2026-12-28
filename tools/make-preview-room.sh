#!/usr/bin/env bash
# Usage: make-preview-room.sh pr-NUMBER
# Firebase refuses a new preview past its limit, so the oldest ones of closed pull requests make way.
set -euo pipefail

CHANNEL=$1
LIMIT=50
firebase() { npx --yes firebase-tools@16.0.1 "$@" --non-interactive; }

previews=$(firebase hosting:channel:list --json |
    jq -r '.result.channels[].name | split("/") | last | select(test("^pr-[0-9]+$"))' | sort -t- -k2n)
if grep -qx "$CHANNEL" <<<"$previews"; then exit; fi
excess=$(($(wc -l <<<"$previews") - LIMIT + 1))
if [ "$excess" -le 0 ]; then exit; fi

open=$(gh pr list --state open --limit 1000 --json number --jq '.[] | "pr-\(.number)"')
# This pull request is open, so a list without it cannot be trusted to say what is closed.
grep -qx "$CHANNEL" <<<"$open" || { echo "Could not tell which pull requests are open." >&2; exit 1; }

closed=$(grep -vxF "$open" <<<"$previews" || true)
for old in $(head -n "$excess" <<<"$closed"); do
    firebase hosting:channel:delete "$old" --force
done
