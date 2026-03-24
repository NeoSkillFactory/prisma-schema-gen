#!/usr/bin/env bash
# validate_schema.sh — Validate a Prisma schema file
# Usage: validate_schema.sh <schema_path>
# Exit codes: 0=valid, 1=invalid, 2=file not found, 3=npx missing, 4=prisma error

set -euo pipefail

SCHEMA_PATH="${1:-}"
INJECTED_DATASOURCE=false
TMPFILE=""

cleanup() {
  if [ -n "$TMPFILE" ] && [ -f "$TMPFILE" ]; then
    rm -f "$TMPFILE"
  fi
}
trap cleanup EXIT

if [ -z "$SCHEMA_PATH" ]; then
  echo "Usage: validate_schema.sh <schema_path>" >&2
  exit 2
fi

if [ ! -f "$SCHEMA_PATH" ]; then
  echo "Error: File '$SCHEMA_PATH' not found" >&2
  exit 2
fi

if [ ! -s "$SCHEMA_PATH" ]; then
  echo "Error: File '$SCHEMA_PATH' is empty" >&2
  exit 1
fi

if ! command -v npx &>/dev/null; then
  echo "Error: 'npx' not found in PATH" >&2
  exit 3
fi

# Check if schema has a datasource block
if ! grep -q "datasource\s" "$SCHEMA_PATH"; then
  INJECTED_DATASOURCE=true
  TMPFILE=$(mktemp --suffix=.prisma)
  cat > "$TMPFILE" <<'HEADER'
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

HEADER
  cat "$SCHEMA_PATH" >> "$TMPFILE"
  SCHEMA_PATH="$TMPFILE"
fi

# Run prisma format (with timeout)
FORMAT_OUTPUT=""
FORMAT_EXIT=0
FORMAT_OUTPUT=$(timeout 30 npx prisma format --schema="$SCHEMA_PATH" 2>&1) || FORMAT_EXIT=$?

if [ $FORMAT_EXIT -eq 124 ]; then
  echo "Error: prisma format timed out after 30 seconds" >&2
  exit 4
fi

# Run prisma validate (with timeout)
VALIDATE_OUTPUT=""
VALIDATE_EXIT=0
VALIDATE_OUTPUT=$(timeout 30 npx prisma validate --schema="$SCHEMA_PATH" 2>&1) || VALIDATE_EXIT=$?

if [ $VALIDATE_EXIT -eq 124 ]; then
  echo "Error: prisma validate timed out after 30 seconds" >&2
  exit 4
fi

if [ $VALIDATE_EXIT -eq 0 ]; then
  echo "VALID"
  exit 0
else
  echo "INVALID"
  echo "$VALIDATE_OUTPUT"
  exit 1
fi
