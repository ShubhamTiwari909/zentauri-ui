# ADR 0013: Continuous integration

- **Status:** Accepted (Phase 8, v1.0)
- **Date:** 2026-12-08
- **Code:** `.github/workflows/ci.yml`

## Context

The README and the docs say every export target is built and run in a browser, and the test suites do that. But nothing ran them automatically: a change could reach `main` with a broken export target if nobody ran `pnpm test:e2e` first. v1.0 needs that guarantee on every change, and the release workflow will build on the same jobs.

## Decisions

| Topic         | Rule                                                                                                                                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| When          | On every pull request and every push to `main`. A newer push to the same branch cancels the run in progress.                                                                                                                                          |
| Same commands | CI runs the scripts people run locally, nothing CI-only: `pnpm format:check`, `lint`, `typecheck`, `test`, `build` and `test:e2e`. A failure in CI can be reproduced with the same command.                                                           |
| Two jobs      | **Checks** (format, lint, types, unit and parity tests, the build with the docs link check) and **End-to-end** run side by side, so a formatting slip is reported in a few minutes without waiting for the browser tests.                             |
| Versions      | Node 24, the active LTS release, within the `engines` range of 20.19 and later. pnpm comes from `packageManager` in `package.json`, and installs use the lockfile as it is (`--frozen-lockfile`). Actions are pinned to their current major versions. |
| Browsers      | The full Chromium build, which the Playwright config asks for (`channel: "chromium"`), installed with its system packages. The download is cached by lockfile.                                                                                        |
| Export builds | The e2e setup builds each export target into `tests/e2e/.build` and skips targets whose files haven't changed. CI caches that folder, keyed by the export snapshots, so a change that touches one sample rebuilds only that sample.                   |
| Failures      | Playwright retries a failed test twice in CI and records a trace on the first retry. The test results, traces included, are kept as an artifact for 14 days.                                                                                          |
| Permissions   | The workflow can only read the repository.                                                                                                                                                                                                            |

## Consequences

- The README's claim that every export target is checked in CI is true once the repository is on GitHub. Until there is a remote, these jobs haven't run there. Their steps were run locally from a clean copy of the tree: the checks job's commands pass, and so does the end-to-end suite.
- The end-to-end job takes the longest: about six minutes locally on four workers when export builds are cached, and longer on CI's runners and on a first run.
- Branch protection, requiring these jobs before merging, is a repository setting to turn on once the repository is on GitHub.
- The release workflow (publishing packages to npm) comes with the npm packages, after the name and trademark check.
