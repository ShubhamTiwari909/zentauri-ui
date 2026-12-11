# Changesets

Each file here describes one change to the npm packages (`@motion-studio/core`, `engines` and `exporters`) and how it bumps their version. Add one with `pnpm changeset` in any pull request that changes what the packages do or export. The release workflow gathers them into a "Version packages" pull request, which bumps the versions and writes the changelogs. See CONTRIBUTING.md and ADR 0018.

The three packages share one version number, so a change to any of them releases all three.
