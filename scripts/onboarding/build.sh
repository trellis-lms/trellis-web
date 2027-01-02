#!/usr/bin/env bash
# Rebuilds every introduction film into public/onboarding/, from the real screens of a release build
# against a fresh backend with its sample accounts. Never run in CI: it needs Docker, Python with numpy
# and takes about half an hour.
#
#   TRELLIS_BACKEND_DIR=../trellis-backend scripts/onboarding/build.sh
#
# Its own compose project, database volume included, is created and removed by this script. The
# ports below can be moved; TRELLIS_BACKEND_VERSION reuses a backend image instead of building one.
# ONBOARDING_FILMS records only the named ones (default "teacher learn review"); the others keep their files.
# ONBOARDING_WORK_DIR keeps the captured screens and the full-size masters; ONBOARDING_LOCK is put in
# front of each render, for example "lockf -k /tmp/heavy.lock".
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
web=$(cd "$here/../.." && pwd)
backend=$(cd "${TRELLIS_BACKEND_DIR:?Set TRELLIS_BACKEND_DIR to a trellis-backend checkout}" && pwd)

export TRELLIS_PG_PORT=${TRELLIS_PG_PORT:-55511}
export TRELLIS_BACKEND_PORT=${TRELLIS_BACKEND_PORT:-18511}
export TRELLIS_BACKEND_MGMT_PORT=${TRELLIS_BACKEND_MGMT_PORT:-18512}
web_port=${ONBOARDING_WEB_PORT:-3512}
export TRELLIS_APP_ORIGINS="http://localhost:$web_port"
project=trellis-onboarding
compose=(docker compose -p "$project" -f "$backend/build-logic/docker/compose.yml" --profile app)
read -r -a lock <<<"${ONBOARDING_LOCK:-}"
films=" ${ONBOARDING_FILMS:-teacher learn review} "
wants() { [[ $films == *" $1 "* ]]; }

if [ -n "${ONBOARDING_WORK_DIR:-}" ]; then
  mkdir -p "$ONBOARDING_WORK_DIR"
  work=$(cd "$ONBOARDING_WORK_DIR" && pwd)
else
  work=$(mktemp -d)
fi
server=""
cleanup() {
  [ -z "$server" ] || kill "$server" 2>/dev/null || true
  "${compose[@]}" down -v >/dev/null 2>&1 || true
  [ -n "${ONBOARDING_WORK_DIR:-}" ] || rm -rf "$work"
}
trap cleanup EXIT

if [ -n "${TRELLIS_BACKEND_VERSION:-}" ]; then
  image=(--no-build)
else
  export TRELLIS_BACKEND_VERSION=onboarding
  image=(--build)
  (cd "$backend" && ./gradlew :trellis-app:bootJar)
fi
"${compose[@]}" up -d "${image[@]}" postgres setup backend
api="http://localhost:$TRELLIS_BACKEND_PORT"
for _ in $(seq 1 90); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "$api/api/auth/me")" = 401 ] && break
  sleep 2
done
"${compose[@]}" exec -T postgres psql -U trellis -d trellis -q -v ON_ERROR_STOP=1 <"$here/teacher/prepare.sql"

(cd "$here" && npm ci --no-audit --no-fund)
cd "$web"
NEXT_PUBLIC_MOCK_DOMAINS=false ${lock[@]+"${lock[@]}"} npm run build
TRELLIS_BACKEND_URL="$api" TRELLIS_SESSION_SECRET=$(openssl rand -base64 32) \
  node_modules/.bin/next start -p "$web_port" >"$work/web.log" 2>&1 &
server=$!
until curl -s -o /dev/null "http://localhost:$web_port/en/login"; do
  kill -0 "$server"
  sleep 1
done

export ONBOARDING_WEB_URL="http://localhost:$web_port"
export ONBOARDING_DB="$project-postgres-1"

# The learning film first: once the class chain has an exam whose key is hidden, the mistakes page says so.
if wants learn; then
  learn="$here/learn/capture"
  node --input-type=module -e "await (await import('$learn/story.mjs')).prepare()"
  node "$learn/desktop.mjs" "$work/learn"
  python3 "$here/score.py" "$work/learn/score.wav"
fi

if wants teacher; then
  ONBOARDING_CAPTURE_DIR="$work/teacher" node "$here/teacher/record.mjs"
  node "$here/teacher/events.mjs" "$work/teacher"
  python3 "$here/score.py" "$work/teacher/score.wav" "$work/teacher/events.json"
fi

# Its own student, so nothing the other films did shows in it.
if wants review; then
  node "$here/review/capture/desktop.mjs" "$work/review"
  node "$here/review/events.mjs" "$work/review"
  python3 "$here/score.py" "$work/review/score.wav" "$work/review/events.json"
fi

# The poster is taken at the given second of each film.
for film in teacher:12.8 learn:6 review:38; do
  name=${film%:*}
  wants "$name" || continue
  ${lock[@]+"${lock[@]}"} nice node "$here/render.mjs" "$name" "$work/$name" "$work/$name.mp4"
  node "$here/encode.mjs" "$work/$name.mp4" "$name" 1280 "${film#*:}"
done
node "$here/name.mjs"
