#!/usr/bin/env bash
set -euo pipefail

# CI and local runs use the same ARM64 Linux browser/font/Node image.
image='mcr.microsoft.com/playwright:v1.58.2-jammy@sha256:4698a73749c5848d3f5fcd42a2174d172fcad2b2283e087843b115424303a565'
mode="${1:-compare}"
case "$mode" in
  compare|update|diagnose) ;;
  *) echo 'Usage: bash scripts/visualguard/run-container.sh [compare|update|diagnose] [--project NAME] [--case TITLE]' >&2; exit 2 ;;
esac
if (( $# > 0 )); then shift; fi
project=''
test_case=''
while (( $# )); do
  [[ "$mode" == diagnose ]] || { echo 'Filters are only available for diagnose.' >&2; exit 2; }
  (( $# >= 2 )) || { echo 'Each filter flag requires a value.' >&2; exit 2; }
  case "$1" in
    --project) [[ -z "$project" ]] || { echo 'Duplicate project.' >&2; exit 2; }; project="$2" ;;
    --case) [[ -z "$test_case" ]] || { echo 'Duplicate case.' >&2; exit 2; }; test_case="$2" ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift 2
done
if [[ "$mode" == diagnose ]]; then
  [[ -n "$project" || -n "$test_case" ]] || { echo 'Specify --project and/or --case for diagnose.' >&2; exit 2; }
  if [[ -n "$project" && ! "$project" =~ ^(light|dark)-(desktop|mobile|narrow)$ ]]; then
    echo 'Unknown visual project.' >&2; exit 2
  fi
  if [[ -n "$test_case" && ! "$test_case" =~ ^[A-Za-z0-9\ -]+$ ]]; then
    echo 'Case title must contain only letters, numbers, spaces and hyphens.' >&2; exit 2
  fi
fi

repo_root="$(git rev-parse --show-toplevel)"
mkdir -p "$repo_root/.visualguard"
snapshot="$(mktemp -d "$repo_root/.visualguard/workspace.XXXXXX")"
trap 'rm -rf "$snapshot"' EXIT
cd "$repo_root"
# Include reviewable local changes, exclude ignored builds, credentials and caches.
git ls-files --cached --others --exclude-standard -z |
  while IFS= read -r -d '' file; do
    if [[ -e "$file" || -L "$file" ]]; then printf '%s\0' "$file"; fi
  done | tar --null -T - -cf - | tar -xf - -C "$snapshot"
# This includes the complete copied source, the pinned image and fixed build
# environment. Baselines are restored separately and never cached as build outputs.
build_key="$(node "$repo_root/scripts/visualguard/snapshot-key.mjs" "$snapshot" "$image|linux/arm64|CI=1|HUSKY=0|NEXT_TELEMETRY_DISABLED=1")"
# Baselines were removed from the current tree to keep generated images out of
# the checkout. Restore the reviewed sets from immutable Git history, never from
# the candidate under test. Shallow CI checkouts need this one historical commit.
baseline_revision="$(node -p 'require("./apps/component-library/visualguard/baseline-provenance.json").baselineRevision')"
if [[ ! "$baseline_revision" =~ ^[0-9a-f]{40}$ ]]; then
  echo 'baselineRevision must pin a full Git commit SHA.' >&2
  exit 2
fi
if ! git cat-file -e "$baseline_revision^{commit}" 2>/dev/null; then
  git fetch --no-tags --depth=1 origin "$baseline_revision"
fi
baseline_path='apps/component-library/visualguard/baselines'
# Discard any untracked host references copied by older checkouts as well.
rm -rf -- "$snapshot/$baseline_path"
git archive "$baseline_revision" "$baseline_path" | tar -xf - -C "$snapshot"
echo "Reviewed typography references: $baseline_revision"

results="$repo_root/apps/component-library/visualguard-results"
if [[ "$mode" == diagnose ]]; then
  results="$results/diagnostic"
  echo 'Diagnostic only: this does not verify the complete matrix or update references.'
fi
mkdir -p "$results"
source_revision="$(git rev-parse HEAD)"

set +e
docker run --rm --platform linux/arm64 --ipc=host \
  --mount "type=bind,source=$snapshot,target=/workspace" \
  --mount "type=bind,source=$results,target=/workspace/apps/component-library/visualguard-results" \
  --mount "type=volume,source=zentauri-visualguard-pnpm-v9,target=/pnpm/store" \
  --mount "type=volume,source=zentauri-visualguard-build-v1,target=/visualguard-build-cache" \
  --mount type=volume,target=/workspace/node_modules \
  --mount type=volume,target=/workspace/apps/component-library/node_modules \
  --mount type=volume,target=/workspace/packages/components/node_modules \
  --mount type=volume,target=/workspace/packages/shared/node_modules \
  --mount type=volume,target=/workspace/apps/component-library/.next \
  --mount type=volume,target=/workspace/packages/components/dist \
  --workdir /workspace \
  --env CI=1 --env HUSKY=0 --env NEXT_TELEMETRY_DISABLED=1 \
  --env "VISUALGUARD_HOST_UID=$(id -u)" --env "VISUALGUARD_HOST_GID=$(id -g)" \
  --env "VISUALGUARD_RUN_MODE=$mode" \
  --env "VISUALGUARD_BUILD_KEY=$build_key" \
  --env "VISUALGUARD_PROJECT=$project" --env "VISUALGUARD_CASE=$test_case" \
  --env "VISUALGUARD_RESULTS_DIR=/workspace/apps/component-library/visualguard-results" \
  --env "VISUALGUARD_SOURCE_REVISION=$source_revision" --env "VISUALGUARD_BASELINE_REVISION=$baseline_revision" \
  "$image" bash scripts/visualguard/run-suite.sh
result=$?
set -e
echo "Reports and full log: $results"

if [[ "$mode" == update && "$result" == 0 ]]; then
  # The suite exports complete references before its ownership cleanup.
  echo "Candidate references: $results/candidate-baselines"
  echo 'Inspect these before publishing a new pinned reference revision.'
fi
exit "$result"
