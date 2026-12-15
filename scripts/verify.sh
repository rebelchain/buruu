#!/usr/bin/env bash
set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMMIT_HASH="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"
RUN_DATE="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

echo "============================================================"
echo "Buruu Verification Suite"
echo "Commit: ${COMMIT_HASH}"
echo "Date:   ${RUN_DATE}"
echo "============================================================"

TOTAL=5
PASSED=0
FAILED=0

run_check() {
  local index="$1"
  local label="$2"
  shift 2
  echo ""
  echo "[${index}/${TOTAL}] ${label}"
  if "$@"; then
    echo "-> PASS: ${label}"
    PASSED=$((PASSED + 1))
  else
    echo "-> FAIL: ${label}"
    FAILED=$((FAILED + 1))
  fi
}

check_demo_repo_m1_repro() {
  local output
  if output="$(npm --prefix examples/demo-repo test 2>&1)"; then
    echo "Expected examples/demo-repo M1 reproduction test to FAIL, but it passed."
    echo "$output"
    return 1
  fi
  if echo "$output" | grep -q -- "-50 !== 0"; then
    echo "Verified deterministic M1 bug reproduction FAIL (-50 !== 0)."
    return 0
  fi
  echo "Demo repo failed with unexpected output:"
  echo "$output"
  return 1
}

run_check 1 "TypeScript typecheck (npm run typecheck)" npm run typecheck
run_check 2 "Vitest Red-Green & unit suite (npm test)" npm test
run_check 3 "Demo repo M1 deterministic FAIL reproduction" check_demo_repo_m1_repro
run_check 4 "Next.js production build (npm run build)" npm run build
run_check 5 "Repository hygiene & secret/bundle guard (node scripts/check-hygiene.mjs)" node scripts/check-hygiene.mjs

echo ""
echo "============================================================"
if [ "$FAILED" -eq 0 ]; then
  echo "ALL CHECKS PASSED (${PASSED}/${TOTAL})"
  echo "============================================================"
  exit 0
else
  echo "VERIFICATION FAILED (${PASSED}/${TOTAL} passed, ${FAILED} failed)"
  echo "============================================================"
  exit 1
fi
