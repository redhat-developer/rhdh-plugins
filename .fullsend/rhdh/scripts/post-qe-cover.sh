#!/usr/bin/env bash
# Publish a stacked test PR, and an overlay e2e PR when the agent proved a
# user-facing flow needs one. This script is the only step allowed to push.
set -euo pipefail

: "${GH_TOKEN:?GH_TOKEN is required}"
: "${REPO_FULL_NAME:?REPO_FULL_NAME is required}"
: "${GITHUB_ISSUE_URL:?GITHUB_ISSUE_URL is required}"
export GH_TOKEN
echo "::add-mask::${GH_TOKEN}"
if [[ -n "${QE_OVERLAY_TOKEN:-}" ]]; then
  echo "::add-mask::${QE_OVERLAY_TOKEN}"
fi

CONTEXT_FILE="${QE_CONTEXT_FILE:-${CI_CONTEXT_FILE:-}}"
: "${CONTEXT_FILE:?QE_CONTEXT_FILE is required}"
[[ -f "${CONTEXT_FILE}" ]] || { echo "::error::Trusted QE context is missing" >&2; exit 1; }
jq empty "${CONTEXT_FILE}"

GITLEAKS_VERSION="8.30.1"
GITLEAKS_SHA256="551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb"
pr_number="${GITHUB_ISSUE_URL##*/}"
tool_dir=""
scan_dir=""
overlay_dir=""
report_sent="false"

comment() {
  local body="$1"
  gh api "repos/${REPO_FULL_NAME}/issues/${pr_number}/comments" -f body="${body}" --silent >/dev/null
  report_sent="true"
}

fail() {
  local reason="$1"
  if [[ "${report_sent}" != "true" ]]; then
    comment "<!-- fullsend:qe-cover-result head=${head_sha:-unknown} outcome=blocked -->
### QE cover stopped

${reason}" || true
  fi
  echo "::error::${reason}" >&2
  exit 1
}

on_exit() {
  local code=$?
  [[ -z "${tool_dir}" ]] || rm -rf -- "${tool_dir}"
  [[ -z "${scan_dir}" ]] || rm -rf -- "${scan_dir}"
  [[ -z "${overlay_dir}" ]] || rm -rf -- "${overlay_dir}"
  if [[ "${code}" -ne 0 && "${report_sent}" != "true" ]]; then
    comment "<!-- fullsend:qe-cover-result head=${head_sha:-unknown} outcome=blocked -->
### QE cover stopped

Host-side validation failed before a pull request was opened." || true
  fi
}
trap on_exit EXIT

install_gitleaks() {
  if command -v gitleaks >/dev/null 2>&1; then
    return
  fi
  tool_dir="$(mktemp -d)"
  curl -fsSL --proto '=https' \
    "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" \
    -o "${tool_dir}/gitleaks.tar.gz"
  echo "${GITLEAKS_SHA256}  ${tool_dir}/gitleaks.tar.gz" | sha256sum -c --quiet
  tar xzf "${tool_dir}/gitleaks.tar.gz" -C "${tool_dir}" gitleaks
  PATH="${tool_dir}:${PATH}"
  export PATH
}

result_file=""
if [[ -n "${FULLSEND_VALIDATED_ITERATION_DIR:-}" ]]; then
  if [[ -f "${FULLSEND_VALIDATED_ITERATION_DIR}/agent-result.json" ]]; then
    result_file="${FULLSEND_VALIDATED_ITERATION_DIR}/agent-result.json"
  elif [[ -f "${FULLSEND_VALIDATED_ITERATION_DIR}/result.json" ]]; then
    result_file="${FULLSEND_VALIDATED_ITERATION_DIR}/result.json"
  fi
else
  shopt -s nullglob
  for output_dir in iteration-*/output; do
    if [[ -f "${output_dir}/agent-result.json" ]]; then
      result_file="${output_dir}/agent-result.json"
    elif [[ -f "${output_dir}/result.json" ]]; then
      result_file="${output_dir}/result.json"
    fi
  done
fi
[[ -n "${result_file}" && -f "${result_file}" ]] || fail "Validated QE result was not found."
jq empty "${result_file}"

head_sha="$(jq -r '._fullsend_qe.head_sha' "${CONTEXT_FILE}")"
base_sha="$(jq -r '._fullsend_qe.base_sha' "${CONTEXT_FILE}")"
workspace="$(jq -r '._fullsend_qe.workspace' "${CONTEXT_FILE}")"
head_ref="$(jq -r '.pull_request.head.ref' "${CONTEXT_FILE}")"
qe_branch="$(jq -r '._fullsend_qe.branch' "${CONTEXT_FILE}")"
overlay_repo="$(jq -r '._fullsend_qe.overlay_repo' "${CONTEXT_FILE}")"
ctx_pr="$(jq -r '._fullsend_qe.pr_number' "${CONTEXT_FILE}")"
[[ "${ctx_pr}" == "${pr_number}" ]] || fail "The PR number does not match trusted dispatch context."
[[ "${qe_branch}" == "qe/${pr_number}-${head_sha:0:12}" ]] || fail "QE branch name does not match the analyzed head."
[[ "${overlay_repo}" == "redhat-developer/rhdh-plugin-export-overlays" ]] || fail "Unexpected overlay repository."

[[ "$(jq -r '.pr.number' "${result_file}")" == "${pr_number}" ]] || fail "Agent result PR does not match."
[[ "$(jq -r '.pr.head_sha' "${result_file}")" == "${head_sha}" ]] || fail "Agent result head does not match."
[[ "$(jq -r '.analyzed_head_sha' "${result_file}")" == "${head_sha}" ]] || fail "Analyzed head does not match."
[[ "$(jq -r '.pr.head_ref' "${result_file}")" == "${head_ref}" ]] || fail "Agent result branch does not match."
[[ "$(jq -r '.workspace' "${result_file}")" == "${workspace}" ]] || fail "Agent changed the workspace boundary."

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=resolve-git-repo-dir.sh
source "${script_dir}/resolve-git-repo-dir.sh"
repo_dir="$(resolve_git_repo_dir)" || fail "Validated extracted repository is unavailable."

status="$(jq -r '.status' "${result_file}")"
local_head="$(git -C "${repo_dir}" rev-parse HEAD)"
if [[ "${status}" != "committed" && "${local_head}" != "${head_sha}" ]]; then
  fail "The agent committed repository changes without a committed result."
fi

current_pr="$(gh api "repos/${REPO_FULL_NAME}/pulls/${pr_number}")"
if [[ "$(jq -r '.state' <<<"${current_pr}")" != "open" ]]; then
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=stale -->
### QE cover stopped

The dev pull request is no longer open."
  exit 0
fi
if [[ "$(jq -r '.head.sha' <<<"${current_pr}")" != "${head_sha}" ]]; then
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=stale -->
### QE cover stopped

The dev pull request moved while tests were being written. Comment \`/qe-cover\` to run again."
  exit 0
fi
if jq -e '.labels | any(.[]; .name == "fullsend-no-qe")' <<<"${current_pr}" >/dev/null; then
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=skipped -->
### QE cover stopped

\`fullsend-no-qe\` is set, so no test pull request was opened."
  exit 0
fi

if [[ "${status}" == "blocked" ]]; then
  summary="$(jq -r '.summary' "${result_file}")"
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=blocked -->
### QE cover found no safe test change

${summary}"
  exit 0
fi

plugin_note="No plugin test PR was needed."
if [[ "${status}" == "committed" ]]; then
  jq -e '.verification | length > 0 and all(.[]; .passed == true and .exit_code == 0)' \
    "${result_file}" >/dev/null || fail "Required verification did not pass."
  [[ "$(jq -r '.commit' "${result_file}")" == "${local_head}" ]] || fail "Result commit does not match the extracted repository."
  [[ -z "$(git -C "${repo_dir}" status --porcelain)" ]] || fail "QE worktree contains uncommitted changes."

  guard_json="$(bash "${script_dir}/check-qe-cover-diff.sh" "${repo_dir}" "${head_sha}" "${workspace}" "${pr_number}")" \
    || fail "The QE diff violated the test-only limits."
  jq -e --argjson guard "${guard_json}" '(.files | sort) == ($guard.files | sort)' "${result_file}" >/dev/null \
    || fail "The result file list does not match the commit."

  install_gitleaks
  scan_dir="$(mktemp -d)"
  cp "${result_file}" "${scan_dir}/agent-result.json"
  git -C "${repo_dir}" diff --binary --no-ext-diff "${head_sha}..${local_head}" >"${scan_dir}/qe.patch"
  if ! gitleaks detect --source "${scan_dir}" --no-git --redact; then
    fail "Secret scanning rejected the test patch."
  fi

  current_pr="$(gh api "repos/${REPO_FULL_NAME}/pulls/${pr_number}")"
  [[ "$(jq -r '.state' <<<"${current_pr}")" == "open" ]] || fail "The dev PR closed before push."
  [[ "$(jq -r '.head.sha' <<<"${current_pr}")" == "${head_sha}" ]] || fail "The dev PR moved before push."
  if jq -e '.labels | any(.[]; .name == "fullsend-no-qe")' <<<"${current_pr}" >/dev/null; then
    fail "fullsend-no-qe became active before push."
  fi

  gh auth setup-git
  remote_sha="$(git -C "${repo_dir}" ls-remote origin "refs/heads/${qe_branch}" | awk 'NR == 1 {print $1}')"
  if [[ -z "${remote_sha}" ]]; then
    git -C "${repo_dir}" push --porcelain origin "${local_head}:refs/heads/${qe_branch}" \
      || fail "Pushing the QE branch was rejected."
  elif [[ "${remote_sha}" != "${local_head}" ]]; then
    fail "The QE branch already exists at a different commit."
  fi

  existing="$(gh pr list --repo "${REPO_FULL_NAME}" --head "${qe_branch}" --state open \
    --json number,url --jq '.[0] // empty')"
  if [[ -n "${existing}" ]]; then
    plugin_number="$(jq -r '.number' <<<"${existing}")"
    plugin_url="$(jq -r '.url' <<<"${existing}")"
  else
    catches="$(jq -r '.failure_to_catch[] | "- " + .' "${result_file}")"
    checks="$(jq -r '.verification[] | "- \`" + .command + "\`"' "${result_file}")"
    plugin_url="$(gh pr create --repo "${REPO_FULL_NAME}" \
      --base "${head_ref}" \
      --head "${qe_branch}" \
      --title "test(qe): cover #${pr_number}" \
      --body "$(cat <<EOF
Stacked on \`${head_ref}\` for #${pr_number}.

This pull request adds the cheapest tests that fail if that change regresses. It does not change product code.

### What these tests catch

${catches}

### Verification

${checks}

Stacked-On-PR: #${pr_number}
EOF
)")"
    plugin_number="${plugin_url##*/}"
  fi
  plugin_note="Opened stacked test PR #${plugin_number}: ${plugin_url}"
elif [[ "${status}" != "covered" ]]; then
  fail "Unknown QE result status."
fi

e2e_note="E2E was not required."
if [[ "$(jq -r '.e2e.required' "${result_file}")" == "true" ]]; then
  if [[ -z "${QE_OVERLAY_TOKEN:-}" ]]; then
    reason="$(jq -r '.e2e.reason' "${result_file}")"
    e2e_note="E2E is required (${reason}), but no overlay push token is configured, so no overlay PR was opened."
  else
    existing_overlay="$(GH_TOKEN="${QE_OVERLAY_TOKEN}" gh pr list --repo "${overlay_repo}" \
      --state open --limit 100 --json url,body \
      --jq ".[] | select(.body | contains(\"Plugins-PR: #${pr_number}\")) | .url" | head -n 1)"
    if [[ -n "${existing_overlay}" ]]; then
      e2e_note="Overlay e2e PR already open: ${existing_overlay}"
    else
    helper="${GITHUB_WORKSPACE}/scripts/ci/fullsend-qe-cover.cjs"
    [[ -f "${helper}" ]] || fail "QE cover helper is missing from the base checkout."
    overlay_dir="$(mktemp -d)"
    GH_TOKEN="${QE_OVERLAY_TOKEN}" gh repo clone "${overlay_repo}" "${overlay_dir}/repo" -- --depth=1 \
      || fail "Could not clone the overlay repository."
    set +e
    apply_out="$(node "${helper}" apply-e2e "${workspace}" "${result_file}" "${overlay_dir}/repo" 2>&1)"
    apply_code=$?
    set -e
    if [[ "${apply_code}" -eq 2 ]]; then
      e2e_note="E2E is required, but \`${overlay_repo}\` has no \`workspaces/${workspace}/e2e-tests\` directory, so no overlay PR was opened."
    elif [[ "${apply_code}" -ne 0 ]]; then
      fail "Refused to write the overlay spec. ${apply_out}"
    else
      reason="$(jq -r '.e2e.reason' "${result_file}")"
      if [[ -n "$(git -C "${overlay_dir}/repo" status --porcelain)" ]]; then
        install_gitleaks
        scan_dir="$(mktemp -d)"
        jq -r '.e2e.files[].contents' "${result_file}" > "${scan_dir}/e2e.txt"
        if ! gitleaks detect --source "${scan_dir}" --no-git --redact; then
          fail "Secret scanning rejected the e2e spec."
        fi
        overlay_branch="qe/plugins-${pr_number}-${head_sha:0:12}"
        git -C "${overlay_dir}/repo" config user.name "rhdh-bot"
        git -C "${overlay_dir}/repo" config user.email "rhdh-bot@users.noreply.github.com"
        while IFS= read -r rel; do
          git -C "${overlay_dir}/repo" add -- "${rel}"
        done < <(jq -r '.e2e.files[].path' "${result_file}")
        git -C "${overlay_dir}/repo" commit -m "test(qe): cover ${REPO_FULL_NAME}#${pr_number}"
        GH_TOKEN="${QE_OVERLAY_TOKEN}" git -C "${overlay_dir}/repo" push origin \
          "HEAD:refs/heads/${overlay_branch}" \
          || fail "Pushing the overlay QE branch was rejected."
        default_branch="$(GH_TOKEN="${QE_OVERLAY_TOKEN}" gh repo view "${overlay_repo}" \
          --json defaultBranchRef --jq '.defaultBranchRef.name')"
        overlay_url="$(GH_TOKEN="${QE_OVERLAY_TOKEN}" gh pr create --repo "${overlay_repo}" \
          --base "${default_branch}" \
          --head "${overlay_branch}" \
          --title "test(qe): cover ${REPO_FULL_NAME}#${pr_number}" \
          --body "$(cat <<EOF
Browser coverage for ${REPO_FULL_NAME}#${pr_number}.

${reason}

Unit, component, and integration tests cannot catch this failure. This spec is the cheapest remaining layer.

Plugins-PR: #${pr_number}
Head: \`${head_sha}\`
EOF
)")"
        e2e_note="Opened overlay e2e PR ${overlay_url}"
      else
        e2e_note="The overlay spec already matches the requested files, so no overlay PR was opened."
      fi
    fi
    fi
  fi
fi

if [[ "${status}" == "covered" && "${e2e_note}" == "E2E was not required." ]]; then
  summary="$(jq -r '.summary' "${result_file}")"
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=covered -->
### QE cover

Existing tests already catch this change.

${summary}"
  exit 0
fi

if [[ "${status}" == "committed" ]]; then
  comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=opened qe=${plugin_number} -->
### QE cover

${plugin_note}

${e2e_note}"
  exit 0
fi

comment "<!-- fullsend:qe-cover-result head=${head_sha} outcome=covered -->
### QE cover

${plugin_note}

${e2e_note}"
exit 0
