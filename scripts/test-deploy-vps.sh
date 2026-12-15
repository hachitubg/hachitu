#!/usr/bin/env bash
set -euo pipefail

deployer="$(cd "$(dirname "$0")" && pwd)/deploy-vps.sh"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
export HACHITU_APP_DIR="$tmp/live"
export RESTART_LOG="$tmp/restarts"
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
export GIT_AUTHOR_NAME=QA GIT_AUTHOR_EMAIL=qa@example.invalid
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

id() { if [[ "$*" == -u ]]; then echo 1000; else command id "$@"; fi; }
flock() { :; }
pnpm() {
  if [[ "$1" == build:deploy ]]; then
    [[ "${FAIL_BUILD:-0}" != 1 ]] || return 23
    mkdir -p dist
    git rev-parse HEAD > dist/index.html
  fi
}
pm2() {
  [[ "$*" == 'restart hachitu' ]] || return 24
  printf '%s\n' "$*" >> "$RESTART_LOG"
}
curl() { :; }
export -f id flock pnpm pm2 curl

git init -q --bare --initial-branch=main "$tmp/origin"
git clone -q "$tmp/origin" "$tmp/source"
cd "$tmp/source"
mkdir -p server src
printf 'initial\n' > server/index.mjs
printf '/dist/\n' > .gitignore
git add .
git commit -qm initial
git push -q origin main
git clone -q "$tmp/origin" "$HACHITU_APP_DIR"
mkdir -p "$HACHITU_APP_DIR/dist"
printf 'old\n' > "$HACHITU_APP_DIR/dist/index.html"

commit() {
  printf '%s\n' "$2" >> "$1"
  git add "$1"
  git commit -qm "$2"
  git push -q origin main
  git rev-parse HEAD
}

frontend=$(commit src/app.vue frontend)
bash "$deployer" "$frontend"
[[ "$(<"$HACHITU_APP_DIR/dist/index.html")" == "$frontend" ]]
[[ "$(<"$RESTART_LOG")" == 'restart hachitu' ]]

backend=$(commit server/index.mjs backend)
bash "$deployer" "$backend"
[[ "$(<"$HACHITU_APP_DIR/dist/index.html")" == "$backend" ]]
[[ "$(<"$RESTART_LOG")" == $'restart hachitu\nrestart hachitu' ]]

broken=$(commit src/app.vue broken)
if FAIL_BUILD=1 bash "$deployer" "$broken"; then
  echo 'A failed build unexpectedly passed.' >&2
  exit 1
fi
[[ "$(<"$HACHITU_APP_DIR/dist/index.html")" == "$backend" ]]
[[ "$(git -C "$HACHITU_APP_DIR" rev-parse HEAD)" == "$backend" ]]
bash "$deployer" "$frontend"
[[ "$(git -C "$HACHITU_APP_DIR" rev-parse HEAD)" == "$backend" ]]
[[ "$(<"$RESTART_LOG")" == $'restart hachitu\nrestart hachitu' ]]
echo 'PASS: frontend, backend, failed build and stale SHA'
