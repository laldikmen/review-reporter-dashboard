#!/usr/bin/env bash
# One-time setup for .github/workflows/weekly-data.yml. Safe to run again.
# Usage: PROJECT_ID=<google project> ./scripts/connect-google-cloud.sh
#
# Lets that workflow read the agent's bucket without a stored key: GitHub
# proves which repo and branch is asking, and Google gives short-lived access.
# Only this repo's main branch is accepted, and it can only read.
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID to the Google Cloud project}"
REPO="${REPO:-laldikmen/review-reporter-dashboard}"
BUCKET="${BUCKET:-${PROJECT_ID}-review-reporter}"
POOL=github
PROVIDER=dashboard
# The number stays the same if the repo is renamed, and nobody can reuse it.
REPO_ID=$(gh api "repos/$REPO" --jq .id)
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format="value(projectNumber)")
POOL_NAME="projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$POOL"

echo "==> Google: turn on the token service"
gcloud services enable sts.googleapis.com iamcredentials.googleapis.com --project "$PROJECT_ID"

echo "==> Google: trust the main branch of $REPO"
gcloud iam workload-identity-pools describe "$POOL" --location global --project "$PROJECT_ID" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create "$POOL" --location global --project "$PROJECT_ID" \
    --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers describe "$PROVIDER" --workload-identity-pool "$POOL" \
  --location global --project "$PROJECT_ID" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --workload-identity-pool "$POOL" \
    --location global --project "$PROJECT_ID" --display-name "Review Reporter Dashboard" \
    --issuer-uri "https://token.actions.githubusercontent.com" \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition "assertion.repository_id == '$REPO_ID' && assertion.ref == 'refs/heads/main'"

echo "==> Google: allow it to read gs://$BUCKET, nothing else"
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --role roles/storage.objectViewer \
  --member "principalSet://iam.googleapis.com/$POOL_NAME/attribute.repository_id/$REPO_ID" >/dev/null

echo "==> GitHub: tell the workflow where to look (these are not secrets)"
gh variable set GCP_PROJECT --repo "$REPO" --body "$PROJECT_ID"
gh variable set GCP_WORKLOAD_IDENTITY_PROVIDER --repo "$REPO" --body "$POOL_NAME/providers/$PROVIDER"
gh variable set REVIEWS_BUCKET --repo "$REPO" --body "$BUCKET"

echo "==> GitHub: allow workflows to open pull requests"
gh api -X PUT "repos/$REPO/actions/permissions/workflow" \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true

echo "Done. Try it: gh workflow run weekly-data.yml --repo $REPO"
