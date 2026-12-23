#!/usr/bin/env bash
# Lets GitHub Actions deploy pushes to main without a stored key, and is safe to run again.
set -euo pipefail

PROJECT=the-conductor-kyleg
PROJECT_NUMBER=725733300710
REPOSITORY_ID=1509158828 # kylegrieder/the-conductor, by id so a renamed copy cannot take its place
ACCOUNT="github-deploy@${PROJECT}.iam.gserviceaccount.com"
RUNTIME_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
# The Firebase CLI refuses to deploy functions without access to this account, even though they don't run as it.
APP_ENGINE_ACCOUNT="${PROJECT}@appspot.gserviceaccount.com"
POOL="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github"

gcloud config set project "$PROJECT" --quiet
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com

gcloud iam service-accounts describe "$ACCOUNT" >/dev/null 2>&1 ||
    gcloud iam service-accounts create github-deploy --display-name="GitHub deploys"

gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"

provider=(the-conductor --location=global --workload-identity-pool=github
    --issuer-uri="https://token.actions.githubusercontent.com"
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id"
    --attribute-condition="assertion.repository_id == '${REPOSITORY_ID}' && assertion.ref == 'refs/heads/main' && assertion.event_name == 'push'")
if gcloud iam workload-identity-pools providers describe the-conductor \
    --location=global --workload-identity-pool=github >/dev/null 2>&1; then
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
    --member="principalSet://iam.googleapis.com/${POOL}/attribute.repository_id/${REPOSITORY_ID}"

for account in "$RUNTIME_ACCOUNT" "$APP_ENGINE_ACCOUNT"; do
    retry gcloud iam service-accounts add-iam-policy-binding "$account" \
        --role=roles/iam.serviceAccountUser --member="serviceAccount:${ACCOUNT}"
done

for role in cloudfunctions.admin run.admin cloudscheduler.admin firebasehosting.admin firebaserules.admin \
    datastore.indexAdmin firebase.viewer serviceusage.serviceUsageConsumer artifactregistry.reader; do
    retry gcloud projects add-iam-policy-binding "$PROJECT" --condition=None \
        --role="roles/${role}" --member="serviceAccount:${ACCOUNT}"
    echo "granted ${role}"
done

echo "Done. Merging to main now deploys."
