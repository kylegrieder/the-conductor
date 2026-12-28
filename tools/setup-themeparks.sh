#!/usr/bin/env bash
# Stores the ThemeParks.wiki key for the job that reads the parks, and is safe to run again.
# The site works without a key, which only lets the record book start further back.
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
POLL_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
SECRET=themeparks-api-key
PARK=7340550b-c14d-4def-80bb-acdb51d49a66

# Nothing typed here is shown, or kept in the shell's history.
read -rsp "ThemeParks.wiki key: " key </dev/tty
echo
[[ "$key" =~ ^[A-Za-z0-9_.-]{8,}$ ]] || { echo "That does not look like a key. Nothing was stored." >&2; exit 1; }

# Only a request with a working key may look this far back.
day=$(date -u -d '20 days ago' +%F)
status=$(curl -sS -o /dev/null -w '%{http_code}' \
    "https://api.themeparks.wiki/v1/entity/${PARK}/history?date=${day}" \
    -H @<(printf 'X-API-Key: %s' "$key"))
[ "$status" = 200 ] || { echo "ThemeParks.wiki did not accept the key (it answered ${status}). Nothing was stored." >&2; exit 1; }
echo "ThemeParks.wiki accepted the key."

gcloud config set project "$PROJECT" --quiet
gcloud services enable secretmanager.googleapis.com
gcloud secrets describe "$SECRET" >/dev/null 2>&1 ||
    gcloud secrets create "$SECRET" --replication-policy=automatic --quiet
printf '%s' "$key" | gcloud secrets versions add "$SECRET" --data-file=- --quiet >/dev/null
gcloud secrets add-iam-policy-binding "$SECRET" --quiet \
    --role=roles/secretmanager.secretAccessor --member="serviceAccount:${POLL_ACCOUNT}" >/dev/null
echo "Done. The site picks the key up within about an hour."
