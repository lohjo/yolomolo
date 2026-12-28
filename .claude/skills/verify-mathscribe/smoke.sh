#!/usr/bin/env bash
# Launch the app, probe every route a signed-out caller can reach, write the
# evidence, stop the app. Works on Linux and on Windows under Git Bash.
#
#   bash .claude/skills/verify-mathscribe/smoke.sh [evidence-dir] [port]
#
# Exits non-zero on the first probe whose status is not the expected one.
set -uo pipefail

EVIDENCE="${1:-evidence}"
PORT="${2:-3123}"
BASE="http://127.0.0.1:${PORT}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
NEXT="${ROOT}/node_modules/next/dist/bin/next"

cd "$ROOT"
mkdir -p "$EVIDENCE"
LOG="${EVIDENCE}/dev-server.log"
RESULTS="${EVIDENCE}/probes.txt"
: > "$RESULTS"

if [ ! -f "$NEXT" ]; then
  echo "next is not installed. Run npm ci first." >&2
  exit 1
fi

node "$NEXT" dev -p "$PORT" > "$LOG" 2>&1 &
SERVER=$!
cleanup() {
  kill "$SERVER" 2>/dev/null
  wait "$SERVER" 2>/dev/null
}
trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null --max-time 2 "${BASE}/api/health" 2>/dev/null; then
    break
  fi
  if ! kill -0 "$SERVER" 2>/dev/null; then
    echo "Dev server exited during startup. See ${LOG}." >&2
    exit 1
  fi
  sleep 1
done

if ! curl -fsS -o /dev/null --max-time 5 "${BASE}/api/health"; then
  echo "Dev server never answered /api/health on ${BASE}. See ${LOG}." >&2
  exit 1
fi

fail=0

probe() { # name method path expected-status
  local name="$1" method="$2" path="$3" want="$4" got
  # A bodyless POST is enough: every route checks the session before it reads
  # the request. Do not switch to -F with a file; that fails under Git Bash.
  if [ "$method" = "POST" ]; then
    got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -X POST "${BASE}${path}")
  else
    got=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "${BASE}${path}")
  fi
  if [ "$got" = "$want" ]; then
    printf 'PASS  %-34s %s %-22s %s\n' "$name" "$method" "$path" "$got" | tee -a "$RESULTS"
  else
    printf 'FAIL  %-34s %s %-22s got %s, wanted %s\n' \
      "$name" "$method" "$path" "$got" "$want" | tee -a "$RESULTS"
    fail=1
  fi
}

echo "# $(date -u +%Y-%m-%dT%H:%M:%SZ)  ${BASE}" | tee -a "$RESULTS"
probe "landing page renders"            GET  /                     200
probe "health needs no session"         GET  /api/health           200
probe "sign-in page renders"            GET  /auth/signin          200
probe "denied page renders"             GET  /auth/denied          200
probe "console redirects when signed out" GET /console             307
probe "convert rejects anonymous"       POST /api/convert          401
probe "enhance rejects anonymous"       POST /api/enhance          401
probe "set-provider rejects anonymous"  POST /api/set-provider     401
probe "history rejects anonymous"       GET  /api/history          401

curl -fsS --max-time 10 "${BASE}/api/health" > "${EVIDENCE}/health.json"
curl -fsS --max-time 20 "${BASE}/" > "${EVIDENCE}/landing.html"
grep -q 'MathScribe' "${EVIDENCE}/landing.html" || {
  echo "FAIL  landing page is missing the product name" | tee -a "$RESULTS"
  fail=1
}

if [ "$fail" -eq 0 ]; then
  echo "All probes passed. Evidence in ${EVIDENCE}/" | tee -a "$RESULTS"
else
  echo "One or more probes failed. Read ${RESULTS} and ${LOG}." | tee -a "$RESULTS"
fi
exit "$fail"
