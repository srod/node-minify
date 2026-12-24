#!/usr/bin/env bash
set -euo pipefail

# imagemin's plugins download native binaries in their postinstall scripts, and
# on Windows the install fails when that server is overloaded (503, 429). Retry
# after a pause. Bun removes the packages it could not finish, so running the
# install again is enough.
LOG="$(mktemp)"
trap 'rm -f "$LOG"' EXIT

for pause in 60 120 240 0; do
  if bun install --frozen-lockfile 2>&1 | tee "$LOG"; then
    exit 0
  fi
  # An out-of-date bun.lock fails the same way every time.
  if grep -q "lockfile is frozen" "$LOG"; then
    exit 1
  fi
  if [ "$pause" -gt 0 ]; then
    echo "::warning::bun install failed, trying again in ${pause}s"
    sleep "$pause"
  fi
done

echo "::error::bun install failed 4 times"
exit 1
