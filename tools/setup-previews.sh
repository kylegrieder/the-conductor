#!/usr/bin/env bash
# Lets GitHub Actions publish a preview of each pull request without a stored key, and is safe to run again.
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
REPOSITORY_ID=1509158828 # kylegrieder/the-conductor, by id so a renamed copy cannot take its place
ACCOUNT="github-preview@${PROJECT}.iam.gserviceaccount.com"
# A pool of its own, because every sign-in in the "github" pool may act as the account that deploys everything.
POOL=github-previews

gcloud config set project "$PROJECT" --quiet

gcloud iam service-accounts describe "$ACCOUNT" >/dev/null 2>&1 ||
    gcloud iam service-accounts create github-preview --display-name="GitHub previews"

gcloud iam workload-identity-pools describe "$POOL" --location=global >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools create "$POOL" --location=global --display-name="GitHub previews"

provider=(pull-requests --location=global --workload-identity-pool="$POOL"
    --issuer-uri="https://token.actions.githubusercontent.com"
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id"
    --attribute-condition="assertion.repository_id == '${REPOSITORY_ID}' && assertion.event_name == 'pull_request'")
if gcloud iam workload-identity-pools providers describe pull-requests \
    --location=global --workload-identity-pool="$POOL" >/dev/null 2>&1; then
    gcloud iam workload-identity-pools providers update-oidc "${provider[@]}"
else
    gcloud iam workload-identity-pools providers create-oidc "${provider[@]}"
fi

# A new service account can take a few seconds to be recognised.
retry() {
    for _ in 1 2 3 4 5; do
        "$@" >/dev/null && return
        sleep 5
    done
    return 1
}

retry gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" \
    --role=roles/iam.workloadIdentityUser \
    --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository_id/${REPOSITORY_ID}"

for role in firebasehosting.admin firebase.viewer cloudfunctions.viewer run.viewer serviceusage.serviceUsageConsumer; do
    retry gcloud projects add-iam-policy-binding "$PROJECT" --condition=None \
        --role="roles/${role}" --member="serviceAccount:${ACCOUNT}"
    echo "granted ${role}"
done

echo "Done. Pull requests now get a preview link."
