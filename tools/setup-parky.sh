#!/usr/bin/env bash
# Stores the Parky key for the job that reads the parks, and is safe to run again with a new key.
# The site works without a key, which only raises Parky's limits.
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
POLL_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
SECRET=parky-api-key

# Nothing typed here is shown, or kept in the shell's history.
read -rsp "Parky key: " key </dev/tty
echo
[[ "$key" =~ ^pk_[A-Za-z0-9_]+$ ]] || { echo "That does not look right. It should start with pk_live_" >&2; exit 1; }

status=$(curl -sS -o /dev/null -w '%{http_code}' https://api.parkypass.com/v1/parks/dl/waits \
    -H @<(printf 'Authorization: Bearer %s' "$key"))
[ "$status" = 200 ] || { echo "Parky did not accept the key (it answered ${status}). Nothing was stored." >&2; exit 1; }
echo "Parky accepted the key."

gcloud config set project "$PROJECT" --quiet
gcloud services enable secretmanager.googleapis.com
gcloud secrets describe "$SECRET" >/dev/null 2>&1 ||
    gcloud secrets create "$SECRET" --replication-policy=automatic --quiet
printf '%s' "$key" | gcloud secrets versions add "$SECRET" --data-file=- --quiet >/dev/null
gcloud secrets add-iam-policy-binding "$SECRET" --quiet \
    --role=roles/secretmanager.secretAccessor --member="serviceAccount:${POLL_ACCOUNT}" >/dev/null
echo "Done. The site picks the key up within about an hour."
