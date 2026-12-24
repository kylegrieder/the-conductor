#!/usr/bin/env bash
# Sets up the guide and leaves it switched off, and is safe to run again.
# Usage: setup-guide.sh          creates the web server's account, then asks for the keys and IDs
#        setup-guide.sh check    signs in to Claude as the web server would, which is free
#        setup-guide.sh on|off   opens or closes the guide, without a deploy
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
API_ACCOUNT="park-api@${PROJECT}.iam.gserviceaccount.com"
OLD_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
DEPLOY_ACCOUNT="github-deploy@${PROJECT}.iam.gserviceaccount.com"
CLAUDE=https://api.anthropic.com
SETTINGS="https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/guide/settings"

# Changes one field and leaves the others alone.
write_setting() {
    curl -fsS -X PATCH "${SETTINGS}?updateMask.fieldPaths=$1" \
        -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "x-goog-user-project: ${PROJECT}" -H 'Content-Type: application/json' \
        -d "{\"fields\":{\"$1\":$2}}" >/dev/null
}

# Prints one stored value, or nothing when it is missing.
read_setting() {
    curl -sS "$SETTINGS" -H "Authorization: Bearer $(gcloud auth print-access-token)" \
        -H "x-goog-user-project: ${PROJECT}" | jq -r ".fields.$1 // empty"
}
claude_id() { read_setting "claude.mapValue.fields.$1.stringValue"; }

# A new account or permission can take a minute or two to be recognised.
retry() {
    for _ in $(seq 15); do
        "$@" >/dev/null 2>&1 && return
        sleep 8
    done
    "$@" >/dev/null
}

GUEST=
end_visit() {
    [ -z "$GUEST" ] || gcloud iam service-accounts remove-iam-policy-binding "$API_ACCOUNT" --quiet \
        --role=roles/iam.serviceAccountOpenIdTokenCreator --member="$GUEST" >/dev/null
}

google_token() {
    gcloud auth print-identity-token --impersonate-service-account="$API_ACCOUNT" \
        --audiences="$CLAUDE" --include-email 2>/dev/null
}

check() {
    local rule organization workspace jwt reply token
    rule=$(claude_id rule) organization=$(claude_id organization) workspace=$(claude_id workspace)
    [ -n "$rule" ] && [ -n "$organization" ] && [ -n "$workspace" ] ||
        { echo "Run this without \"check\" first, to store the Claude IDs." >&2; return 1; }
    echo "Signing in to Claude as the web server. This can take two minutes..."
    # Lets you stand in for the web server during this check only.
    GUEST="user:$(gcloud config get-value account 2>/dev/null)"
    trap end_visit EXIT
    gcloud iam service-accounts add-iam-policy-binding "$API_ACCOUNT" --quiet \
        --role=roles/iam.serviceAccountOpenIdTokenCreator --member="$GUEST" >/dev/null
    retry google_token
    jwt=$(google_token)
    reply=$(jq -n --arg rule "$rule" --arg organization "$organization" --arg workspace "$workspace" \
        --rawfile jwt <(printf '%s' "$jwt") '{grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
            assertion: $jwt, federation_rule_id: $rule, organization_id: $organization, workspace_id: $workspace}' |
        curl -sS "${CLAUDE}/v1/oauth/token" -H 'Content-Type: application/json' \
            -H 'anthropic-beta: oauth-2025-04-20,oidc-federation-2026-04-01' -d @-)
    token=$(jq -r '.access_token // empty' <<<"$reply")
    if [ -z "$token" ]; then
        echo "Claude refused the sign-in: $(jq -r '.error.message? // "no reason given"' <<<"$reply")" >&2
        echo "The reason is listed at https://platform.claude.com/keys/workload-identity?tab=history" >&2
        return 1
    fi
    curl -fsS "${CLAUDE}/v1/models?limit=1" -H 'anthropic-version: 2026-10-21' \
        -H 'anthropic-beta: oauth-2025-04-20' \
        -H @<(printf 'Authorization: Bearer %s' "$token") >/dev/null
    echo "Claude accepted the web server's sign-in."
}

case "${1:-setup}" in
    on)
        [ -n "$(read_setting siteKey)" ] && [ -n "$(claude_id rule)" ] &&
            gcloud secrets versions describe latest --secret=guide-turnstile-secret \
                --project="$PROJECT" >/dev/null 2>&1 ||
            { echo "Run this without \"on\" first, to finish the setup." >&2; exit 1; }
        write_setting open '{"booleanValue":true}'
        echo "The guide is open. It can take a minute to show."
        exit
        ;;
    off) write_setting open '{"booleanValue":false}' && echo "The guide is closed. It can take a minute to hide." && exit ;;
    check) check && exit ;;
    setup) ;;
    *) echo "Usage: $0 [check|on|off]" >&2 && exit 2 ;;
esac

gcloud config set project "$PROJECT" --quiet
gcloud services enable secretmanager.googleapis.com firestore.googleapis.com iamcredentials.googleapis.com

gcloud iam service-accounts describe "$API_ACCOUNT" >/dev/null 2>&1 ||
    gcloud iam service-accounts create park-api --display-name="The Conductor's web server"
retry gcloud projects add-iam-policy-binding "$PROJECT" --condition=None \
    --role=roles/datastore.user --member="serviceAccount:${API_ACCOUNT}"
# Without this, GitHub cannot deploy a function that runs as the account.
retry gcloud iam service-accounts add-iam-policy-binding "$API_ACCOUNT" \
    --role=roles/iam.serviceAccountUser --member="serviceAccount:${DEPLOY_ACCOUNT}"
echo "The web server's account is ready, so its code can deploy."

store_secret() {
    gcloud secrets describe "$1" >/dev/null 2>&1 ||
        gcloud secrets create "$1" --replication-policy=automatic --quiet
    gcloud secrets versions add "$1" --data-file=- --quiet >/dev/null
    echo "stored $1"
}

ask_secret() {
    local value
    # Nothing typed here is shown, or kept in the shell's history.
    read -rsp "$2 (press Enter to keep the current one): " value </dev/tty
    echo
    if [ -n "$value" ]; then
        printf '%s' "$value" | store_secret "$1"
    elif ! gcloud secrets describe "$1" >/dev/null 2>&1; then
        echo "There is no stored one yet, so this is needed." >&2
        ask_secret "$1" "$2"
    fi
}

# Asks until the answer looks right, and offers the stored value.
ask_id() {
    local value
    while true; do
        read -rp "$1${3:+ (press Enter to keep $3)}: " value </dev/tty
        value="${value:-$3}"
        [[ "$value" =~ $2 ]] && break
        echo "That does not look right. It should look like $4" >&2
    done
    printf '%s' "$value"
}

ask_secret guide-turnstile-secret "Turnstile secret key"
site_key=$(ask_id "Turnstile site key, which is public" '^[A-Za-z0-9_-]+$' \
    "$(read_setting siteKey.stringValue)" "0x4AAA...")
write_setting siteKey "{\"stringValue\":\"${site_key}\"}"
gcloud secrets describe guide-session-secret >/dev/null 2>&1 ||
    openssl rand -hex 32 | tr -d '\n' | store_secret guide-session-secret

for name in guide-turnstile-secret guide-session-secret; do
    retry gcloud secrets add-iam-policy-binding "$name" --quiet \
        --role=roles/secretmanager.secretAccessor --member="serviceAccount:${API_ACCOUNT}"
    # An earlier version of this script let the shared account read them.
    gcloud secrets remove-iam-policy-binding "$name" --quiet >/dev/null 2>&1 \
        --role=roles/secretmanager.secretAccessor --member="serviceAccount:${OLD_ACCOUNT}" || true
done

unique_id=$(gcloud iam service-accounts describe "$API_ACCOUNT" --format='value(uniqueId)')
cat <<EOF

Now open https://platform.claude.com/keys/workload-identity in another tab,
choose Connect workload, then Google Cloud, and enter:

    Workspace        the one with your monthly spending limit
    Issuer           https://accounts.google.com
    Audience         ${CLAUDE}
    sub (unique ID)  ${unique_id}
    email            ${API_ACCOUNT}
    Scope            workspace:inference
    Token lifetime   600 seconds

Then copy these three IDs from the Console. They are not passwords.
EOF
rule=$(ask_id "Federation rule ID" '^fdrl_[A-Za-z0-9]+$' "$(claude_id rule)" "fdrl_...")
organization=$(ask_id "Organization ID" '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' \
    "$(claude_id organization)" "00000000-0000-0000-0000-000000000000")
workspace=$(ask_id "Workspace ID" '^wrkspc_[A-Za-z0-9]+$' "$(claude_id workspace)" "wrkspc_...")
write_setting claude "{\"mapValue\":{\"fields\":{\"rule\":{\"stringValue\":\"${rule}\"},\"organization\":{\"stringValue\":\"${organization}\"},\"workspace\":{\"stringValue\":\"${workspace}\"}}}}"

check
echo "Done. The guide stays closed until you run this again with: on"
