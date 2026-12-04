#!/bin/sh
set -eu
cd "$(dirname "$0")"

# This archive is optional. Use the caller's current Node version and an
# explicitly selected CLI, never a machine-specific executable found in /tmp.
if [ -n "${WASP_CLI_JS:-}" ]; then
  if [ ! -f "$WASP_CLI_JS" ]; then
    printf '%s\n' 'WASP_CLI_JS must point to an installed Wasp CLI entry point.' >&2
    exit 1
  fi
  set -- node "$WASP_CLI_JS"
elif command -v wasp >/dev/null 2>&1; then
  set -- wasp
else
  printf '%s\n' 'Install Wasp CLI 0.26.1 to run the optional archive. See wasp-studio/README.md.' >&2
  exit 1
fi
exec "$@" start --client-port 3003 --server-port 3002 --client-url http://127.0.0.1:3003 --server-url http://127.0.0.1:3002
