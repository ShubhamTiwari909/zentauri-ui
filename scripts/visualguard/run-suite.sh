#!/usr/bin/env bash
set -euo pipefail

if [[ "$(node -p 'process.platform + "/" + process.arch')" != linux/arm64 ]]; then
  echo 'Canonical references require the pinned Linux ARM64 container.' >&2
  exit 2
fi

# Linux bind mounts preserve root ownership from installs/builds. Return the
# snapshot and reports to the caller even when a test or build fails, so the
# host can inspect evidence and remove its temporary workspace.
restore_workspace_ownership() {
  local suite_status=$?
  trap - EXIT
  # Symlinks can point at host-only virtualenvs or dependencies outside the
  # filtered install. Skip them: their parent directories control deletion.
  # Some shared host filesystems dereference links even with chown -h.
  if ! bash scripts/visualguard/restore-ownership.sh /workspace "$VISUALGUARD_HOST_UID:$VISUALGUARD_HOST_GID"; then
    echo 'Could not return workspace ownership to the host.' >&2
    exit 1
  fi
  exit "$suite_status"
}
if [[ -n "${VISUALGUARD_HOST_UID:-}" && -n "${VISUALGUARD_HOST_GID:-}" ]]; then
  trap restore_workspace_ownership EXIT
fi

# Serialize installation, cache creation/restoration and captures so another
# local run cannot contend for resources or read a partial tar.
# The host hashes the entire isolated source snapshot plus the pinned environment.
[[ "${VISUALGUARD_BUILD_KEY:-}" =~ ^[0-9a-f]{64}$ ]] || { echo 'Invalid build cache key.' >&2; exit 2; }
exec 9>/visualguard-build-cache/lock
flock -x 9
printf '%s\n' "$VISUALGUARD_SOURCE_REVISION" > "$VISUALGUARD_RESULTS_DIR/source-revision.txt"
printf '%s\n' "$VISUALGUARD_BASELINE_REVISION" > "$VISUALGUARD_RESULTS_DIR/baseline-revision.txt"
printf '%s\n' "$VISUALGUARD_BUILD_KEY" > "$VISUALGUARD_RESULTS_DIR/build-key.txt"
npm install --global pnpm@9.0.0
pnpm install --filter component-library... --frozen-lockfile --store-dir /pnpm/store
# A killed run can leave a partial tar; never treat one as a cache entry.
find /visualguard-build-cache -maxdepth 1 -name '.build-*.tar*' -delete
cache="/visualguard-build-cache/build-$VISUALGUARD_BUILD_KEY.tar"
cache_hit=false
if [[ -f "$cache" ]]; then
  if [[ -f "$cache.sha256" && "$(cat "$cache.sha256")" == "$(sha256sum "$cache" | cut -d' ' -f1)" ]] && tar -xf "$cache" -C /workspace && [[ -f apps/component-library/.next/BUILD_ID && -f packages/components/dist/ui/search.mjs ]]; then
    echo 'VisualGuard build cache hit.'
    cache_hit=true
  else
    echo 'Build cache is incomplete; rebuilding.' >&2
    rm -f -- "$cache" "$cache.sha256"
    find apps/component-library/.next packages/components/dist -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
  fi
fi
if [[ "$cache_hit" == false ]]; then
  echo 'VisualGuard build cache miss; building.'
  pnpm exec turbo run build --filter=component-library --output-logs=errors-only
  temporary="/visualguard-build-cache/.build-$VISUALGUARD_BUILD_KEY-$$.tar"
  rm -f -- "$temporary"
  tar -cf "$temporary" apps/component-library/.next packages/components/dist
  sha256sum "$temporary" | cut -d' ' -f1 > "$temporary.sha256"
  mv -f -- "$temporary" "$cache"
  mv -f -- "$temporary.sha256" "$cache.sha256"
  # Keep only the latest complete build. Locking also protects concurrent runs.
  find /visualguard-build-cache -maxdepth 1 -name 'build-*.tar*' ! -name "build-$VISUALGUARD_BUILD_KEY.tar" ! -name "build-$VISUALGUARD_BUILD_KEY.tar.sha256" -delete
fi
# Keep the lock through capture: two local runs sharing the host can otherwise
# interfere with full-page screenshot stability. It is released on exit.

run_visual() {
  local result=0
  mkdir -p "$VISUALGUARD_RESULTS_DIR"
  # Remove any prior report so an early startup error cannot summarize stale data.
  rm -f -- "$VISUALGUARD_RESULTS_DIR/results.json"
  "$@" > "$VISUALGUARD_RESULTS_DIR/run.log" 2>&1 || result=$?
  if ! node scripts/visualguard/summarize-results.mjs; then
    echo 'No usable report; last lines of the full log:' >&2
    tail -30 "$VISUALGUARD_RESULTS_DIR/run.log" >&2
    [[ "$result" -ne 0 ]] || result=1
  fi
  if [[ "$result" -ne 0 ]]; then
    node scripts/visualguard/summarize-shared-chrome.mjs "$VISUALGUARD_RESULTS_DIR/tests" || true
  fi
  return "$result"
}

if [[ "${VISUALGUARD_RUN_MODE:-compare}" == update ]]; then
  run_visual pnpm --filter component-library visual:update
elif [[ "${VISUALGUARD_RUN_MODE:-compare}" == diagnose ]]; then
  args=(--config visualguard/playwright.config.ts)
  [[ -z "${VISUALGUARD_PROJECT:-}" ]] || args+=(--project "$VISUALGUARD_PROJECT")
  # The full Playwright title contains the project and file. Anchor only the
  # end, and restrict the title characters in the outer script.
  [[ -z "${VISUALGUARD_CASE:-}" ]] || args+=(--grep "${VISUALGUARD_CASE}$")
  run_visual pnpm --filter component-library exec playwright test "${args[@]}"
  node scripts/visualguard/verify-diagnostic.mjs
else
  run_visual pnpm --filter component-library visual:test
fi

if [[ "${VISUALGUARD_RUN_MODE:-compare}" != diagnose ]]; then
  node scripts/visualguard/verify-evidence.mjs
fi

if [[ "${VISUALGUARD_RUN_MODE:-compare}" == update ]]; then
  # Export only complete, verified captures, before ownership cleanup. Preserve
  # the evidence even if host cleanup later fails; callers still get that error.
  candidates=/workspace/apps/component-library/visualguard-results/candidate-baselines
  rm -rf -- "$candidates"
  mkdir -p "$candidates"
  cp -R apps/component-library/visualguard/baselines/. "$candidates/"
fi
