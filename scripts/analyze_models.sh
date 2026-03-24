#!/usr/bin/env bash
# analyze_models.sh — Pre-scan a codebase to find TypeScript/JS model files
# Usage: analyze_models.sh <project_root> [exclude_dirs]
# Exit codes: 0=found, 1=none found, 2=invalid dir, 3=no grep

set -euo pipefail

PROJECT_ROOT="${1:-}"
EXCLUDE_DIRS="${2:-node_modules,dist,build,.next,coverage,.git}"

if [ -z "$PROJECT_ROOT" ]; then
  echo "Usage: analyze_models.sh <project_root> [exclude_dirs]" >&2
  exit 2
fi

if [ ! -d "$PROJECT_ROOT" ]; then
  echo "Error: '$PROJECT_ROOT' is not a valid directory" >&2
  exit 2
fi

# Determine grep tool
GREP_CMD=""
if command -v rg &>/dev/null; then
  GREP_CMD="rg"
elif command -v grep &>/dev/null; then
  GREP_CMD="grep"
else
  echo "Error: Neither 'rg' nor 'grep' found in PATH" >&2
  exit 3
fi

# Build exclude patterns
IFS=',' read -ra EXCLUDES <<< "$EXCLUDE_DIRS"
EXCLUDE_ARGS=()
if [ "$GREP_CMD" = "rg" ]; then
  for exc in "${EXCLUDES[@]}"; do
    EXCLUDE_ARGS+=("--glob" "!${exc}")
  done
else
  for exc in "${EXCLUDES[@]}"; do
    EXCLUDE_ARGS+=("--exclude-dir=${exc}")
  done
fi

CANDIDATES=$(mktemp)
trap "rm -f '$CANDIDATES'" EXIT

# Search 1: TypeScript interfaces/types with field definitions
if [ "$GREP_CMD" = "rg" ]; then
  rg -l "export\s+(interface|type)\s+\w+" \
    --glob "*.ts" --glob "!*.spec.ts" --glob "!*.test.ts" \
    --glob "!*.d.ts" --glob "!*.dto.ts" \
    "${EXCLUDE_ARGS[@]}" "$PROJECT_ROOT" 2>/dev/null >> "$CANDIDATES" || true
else
  grep -rl "export\s\+\(interface\|type\)\s\+\w\+" \
    --include="*.ts" "${EXCLUDE_ARGS[@]}" \
    "$PROJECT_ROOT" 2>/dev/null | \
    grep -v -E '\.(spec|test|d|dto)\.ts$' >> "$CANDIDATES" || true
fi

# Search 2: TypeORM decorators
if [ "$GREP_CMD" = "rg" ]; then
  rg -l "@(Entity|Column|PrimaryGeneratedColumn|ManyToOne|OneToMany|OneToOne|ManyToMany)\(" \
    --glob "*.ts" "${EXCLUDE_ARGS[@]}" "$PROJECT_ROOT" 2>/dev/null >> "$CANDIDATES" || true
else
  grep -rl "@\(Entity\|Column\|PrimaryGeneratedColumn\|ManyToOne\|OneToMany\|OneToOne\|ManyToMany\)(" \
    --include="*.ts" "${EXCLUDE_ARGS[@]}" \
    "$PROJECT_ROOT" 2>/dev/null >> "$CANDIDATES" || true
fi

# Search 3: Sequelize markers
if [ "$GREP_CMD" = "rg" ]; then
  rg -l "(Model\.init\(|DataTypes\.|sequelize\.define\(|belongsTo|hasMany|hasOne|belongsToMany)" \
    --glob "*.ts" --glob "*.js" "${EXCLUDE_ARGS[@]}" "$PROJECT_ROOT" 2>/dev/null >> "$CANDIDATES" || true
else
  grep -rl "\(Model\.init(\|DataTypes\.\|sequelize\.define(\|belongsTo\|hasMany\|hasOne\|belongsToMany\)" \
    --include="*.ts" --include="*.js" "${EXCLUDE_ARGS[@]}" \
    "$PROJECT_ROOT" 2>/dev/null >> "$CANDIDATES" || true
fi

# Deduplicate and filter utility-only files
RESULTS=()
while IFS= read -r filepath; do
  [ -z "$filepath" ] && continue
  # Skip files that only contain utility types
  CONTENT=$(cat "$filepath" 2>/dev/null || true)
  # Check if file has any real field definitions (not just Pick/Omit/Partial wrappers)
  if echo "$CONTENT" | grep -qE '(^\s+\w+\s*[?]?\s*:\s*\w|@Column|@Entity|DataTypes\.|Model\.init)'; then
    RESULTS+=("$filepath")
  fi
done < <(sort -u "$CANDIDATES")

if [ ${#RESULTS[@]} -eq 0 ]; then
  echo "No data model files found in '$PROJECT_ROOT'" >&2
  exit 1
fi

# Output sorted unique paths
printf '%s\n' "${RESULTS[@]}" | sort -u
