#!/usr/bin/env bash
# Stores the guide's keys and leaves it switched off, and is safe to run again.
# Usage: setup-guide.sh          asks for the keys
#        setup-guide.sh on|off   opens or closes the guide, without a deploy
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
RUNTIME_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
SETTINGS="https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/guide/settings"

# Changes one field and leaves the others alone.
write_setting() {
    curl -fsS -X PATCH "${SETTINGS}?updateMask.fieldPaths=$1" \
        -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "x-goog-user-project: ${PROJECT}" -H 'Content-Type: application/json' \
        -d "{\"fields\":{\"$1\":$2}}" >/dev/null
}

has_site_key() {
    curl -fsS "$SETTINGS" -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "x-goog-user-project: ${PROJECT}" | grep -q '"siteKey"'
}

case "${1:-setup}" in
    on)
        has_site_key || { echo "Run this without \"on\" first, to store the keys." >&2; exit 1; }
        write_setting open '{"booleanValue":true}'
        echo "The guide is open. It can take a minute to show."
        exit
        ;;
    off) write_setting open '{"booleanValue":false}' && echo "The guide is closed. It can take a minute to hide." && exit ;;
    setup) ;;
    *) echo "Usage: $0 [on|off]" >&2 && exit 2 ;;
esac

gcloud config set project "$PROJECT" --quiet
gcloud services enable secretmanager.googleapis.com firestore.googleapis.com

store_secret() {
    gcloud secrets describe "$1" >/dev/null 2>&1 ||
        gcloud secrets create "$1" --replication-policy=automatic --quiet
    gcloud secrets versions add "$1" --data-file=- --quiet >/dev/null
    gcloud secrets add-iam-policy-binding "$1" --quiet >/dev/null \
        --role=roles/secretmanager.secretAccessor --member="serviceAccount:${RUNTIME_ACCOUNT}"
    echo "stored $1"
}

ask_secret() {
    local value
    # Nothing typed here is shown, or kept in the shell's history.
    read -rsp "$2 (press Enter to keep the current one): " value </dev/tty
    echo
    [ -z "$value" ] || printf '%s' "$value" | store_secret "$1"
}

ask_secret guide-anthropic-key "Claude API key"
ask_secret guide-turnstile-secret "Turnstile secret key"
read -rp "Turnstile site key, which is public (press Enter to keep the current one): " site_key </dev/tty
if [ -n "$site_key" ]; then
    [[ "$site_key" =~ ^[A-Za-z0-9_-]+$ ]] || { echo "That does not look like a site key" >&2; exit 1; }
    write_setting siteKey "{\"stringValue\":\"${site_key}\"}"
fi
gcloud secrets describe guide-session-secret >/dev/null 2>&1 ||
    openssl rand -hex 32 | tr -d '\n' | store_secret guide-session-secret

echo "Done. The guide stays closed until you run this again with: on"
