#!/usr/bin/env bash
set -euo pipefail

root="$1"
owner="$2"
# These are anonymous Docker volumes, not host files. The results directory is
# a bind mount and must still be visited; never follow symlinks out of snapshot.
find "$root" \( \
  -path "$root/node_modules" -o \
  -path "$root/apps/component-library/node_modules" -o \
  -path "$root/packages/components/node_modules" -o \
  -path "$root/packages/shared/node_modules" -o \
  -path "$root/apps/component-library/.next" -o \
  -path "$root/packages/components/dist" \
\) -prune -o ! -type l -exec chown -h "$owner" {} +
