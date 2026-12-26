#!/usr/bin/env bash
# Host-side preflight for QE cover. Checks out the pull request head and
# stages a trusted context file before the sandbox starts.
set -euo pipefail

: "${GH_TOKEN:?GH_TOKEN is required}"
: "${REPO_FULL_NAME:?REPO_FULL_NAME is required}"
: "${GITHUB_ISSUE_URL:?GITHUB_ISSUE_URL is required}"
export GH_TOKEN
echo "::add-mask::${GH_TOKEN}"

CONTEXT_FILE="${QE_CONTEXT_FILE:-${CI_CONTEXT_FILE:-}}"
: "${CONTEXT_FILE:?QE_CONTEXT_FILE is required}"
[[ -f "${CONTEXT_FILE}" ]] || { echo "::error::Trusted QE context is missing" >&2; exit 1; }
jq empty "${CONTEXT_FILE}"
jq -e '
  ._fullsend_qe.version == 1
  and ._fullsend_qe.kind == "qe-cover"
  and (._fullsend_qe.pr_number | type == "number")
  and (._fullsend_qe.head_sha | test("^[0-9a-f]{40}$"))
  and (._fullsend_qe.base_sha | test("^[0-9a-f]{40}$"))
  and (._fullsend_qe.workspace | test("^[a-z0-9][a-z0-9-]*$"))
  and (._fullsend_qe.branch | test("^qe/[1-9][0-9]*-[0-9a-f]{12}$"))
' "${CONTEXT_FILE}" >/dev/null || {
  echo "::error::Trusted QE context is invalid" >&2
  exit 1
}

[[ "${REPO_FULL_NAME}" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] || {
  echo "::error::Invalid repository identity" >&2
  exit 1
}
[[ "${GITHUB_ISSUE_URL}" =~ ^https://github\.com/[A-Za-z0-9._-]+/[A-Za-z0-9._-]+/pull/[1-9][0-9]*$ ]] || {
  echo "::error::QE cover requires a GitHub pull request URL" >&2
  exit 1
}

pr_number="${GITHUB_ISSUE_URL##*/}"
ctx_pr="$(jq -r '._fullsend_qe.pr_number' "${CONTEXT_FILE}")"
head_sha="$(jq -r '._fullsend_qe.head_sha' "${CONTEXT_FILE}")"
base_sha="$(jq -r '._fullsend_qe.base_sha' "${CONTEXT_FILE}")"
workspace="$(jq -r '._fullsend_qe.workspace' "${CONTEXT_FILE}")"
head_ref_expected="$(jq -r '.pull_request.head.ref' "${CONTEXT_FILE}")"
[[ "${pr_number}" == "${ctx_pr}" ]] || {
  echo "::error::PR URL and QE context disagree" >&2
  exit 1
}

current_pr="$(gh api "repos/${REPO_FULL_NAME}/pulls/${pr_number}")"
[[ "$(jq -r '.state' <<<"${current_pr}")" == "open" ]] || {
  echo "::error::PR is not open" >&2
  exit 1
}
[[ "$(jq -r '.head.sha' <<<"${current_pr}")" == "${head_sha}" ]] || {
  echo "::error::PR head is stale" >&2
  exit 1
}
[[ "$(jq -r '.head.ref' <<<"${current_pr}")" == "${head_ref_expected}" ]] || {
  echo "::error::PR branch does not match the trusted context" >&2
  exit 1
}
[[ "$(jq -r '.head.repo.full_name' <<<"${current_pr}")" == "${REPO_FULL_NAME}" ]] || {
  echo "::error::Fork PRs are not covered automatically" >&2
  exit 1
}
if jq -e '.labels | any(.[]; .name == "fullsend-no-qe")' <<<"${current_pr}" >/dev/null; then
  echo "::error::fullsend-no-qe is active" >&2
  exit 1
fi

repo_dir="${TARGET_REPO:-${TARGET_REPO_DIR:-${GITHUB_WORKSPACE:-}/target-repo}}"
[[ -d "${repo_dir}/.git" ]] || { echo "::error::Target repository checkout is missing" >&2; exit 1; }
git -C "${repo_dir}" config core.hooksPath /dev/null
gh auth setup-git
git -C "${repo_dir}" fetch --no-tags --depth=50 origin "refs/heads/${head_ref_expected}"
git -C "${repo_dir}" checkout -B "${head_ref_expected}" FETCH_HEAD
[[ "$(git -C "${repo_dir}" rev-parse HEAD)" == "${head_sha}" ]] || {
  echo "::error::Fetched branch does not match the analyzed head" >&2
  exit 1
}
if ! git -C "${repo_dir}" cat-file -e "${base_sha}^{commit}" 2>/dev/null; then
  git -C "${repo_dir}" fetch --no-tags --depth=50 origin "${base_sha}" || true
fi
[[ -z "$(git -C "${repo_dir}" status --porcelain)" ]] || {
  echo "::error::Target repository is not clean after checkout" >&2
  exit 1
}

staging="$(mktemp -d)"
trap 'rm -rf "${staging}"' EXIT
gh api --paginate "repos/${REPO_FULL_NAME}/pulls/${pr_number}/files" --jq '.[].filename' \
  > "${staging}/files.txt"

overlay_present=false
overlay_src="$(mktemp -d)"
if GIT_TERMINAL_PROMPT=0 git clone --depth 1 --filter=blob:none --sparse \
  "https://github.com/${OVERLAY_REPO:-redhat-developer/rhdh-plugin-export-overlays}.git" \
  "${overlay_src}" >/dev/null 2>&1; then
  if git -C "${overlay_src}" sparse-checkout set "workspaces/${workspace}/e2e-tests" >/dev/null 2>&1 \
    && [[ -d "${overlay_src}/workspaces/${workspace}/e2e-tests" ]]; then
    mkdir -p /tmp/workspace
    tar -C "${overlay_src}" -cf /tmp/workspace/overlay-e2e.tar "workspaces/${workspace}/e2e-tests"
    overlay_present=true
  fi
fi
rm -rf "${overlay_src}"

helper="${GITHUB_WORKSPACE}/scripts/ci/fullsend-qe-cover.cjs"
[[ -f "${helper}" ]] || { echo "::error::QE cover helper is missing from the base checkout" >&2; exit 1; }
mkdir -p /tmp/workspace
node "${helper}" write-context \
  --workspace "${workspace}" \
  --pr "${pr_number}" \
  --head-sha "${head_sha}" \
  --head-ref "${head_ref_expected}" \
  --base-sha "${base_sha}" \
  --files-file "${staging}/files.txt" \
  --out /tmp/workspace/qe-context.json \
  --overlay-present "${overlay_present}"

echo "QE cover preflight passed for PR #${pr_number} at ${head_sha:0:12}"
