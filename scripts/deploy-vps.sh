#!/usr/bin/env bash
set -euo pipefail

target=${1:?Expected the verified commit SHA}
[[ "$target" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid commit SHA.' >&2; exit 1; }
[[ $(id -u) != 0 ]] || { echo 'Run deployment as the HACHITU service user, not root.' >&2; exit 1; }
cd "${HACHITU_APP_DIR:-/var/www/hachitu/app}"
git_dir=$(git rev-parse --absolute-git-dir)
exec 9>"$git_dir/hachitu-deploy.lock"
flock -w 60 9
[[ -z $(git status --porcelain) ]] || { echo 'VPS checkout has local changes.' >&2; exit 1; }
git fetch origin refs/heads/main
current=$(git rev-parse HEAD)
if [[ "$target" != $(git rev-parse FETCH_HEAD) ]]; then
  echo 'Skipped: this verified commit is no longer the tip of main.'
  exit 0
fi
git merge-base --is-ancestor "$current" "$target" || {
  echo 'VPS checkout cannot fast-forward to the verified commit.' >&2; exit 1;
}

stage=$(mktemp -d "${TMPDIR:-/tmp}/hachitu-release.XXXXXX")
cleanup() {
  rm -rf -- "$stage"
}
trap cleanup EXIT
git clone --quiet --shared --no-checkout -- "$PWD" "$stage"
(
  cd "$stage"
  git checkout --quiet --detach "$target"
  CI=true pnpm install --frozen-lockfile
  pnpm build:deploy
  test -s dist/index.html
)

# Build first so a failed build does not touch the live checkout or served files.
publish=$(mktemp -d "$git_dir/hachitu-publish.XXXXXX")
trap 'cleanup; rm -rf -- "$publish"' EXIT
mv "$stage/dist" "$publish/new-dist"
git merge --ff-only "$target"
CI=true pnpm install --frozen-lockfile
pm2 restart hachitu 9>&-
curl --fail --silent --show-error --max-time 5 --retry 5 --retry-delay 1 \
  --retry-connrefused http://127.0.0.1:3001/api/health > /dev/null

if [[ -d dist ]]; then mv dist "$publish/previous-dist"; fi
if ! mv "$publish/new-dist" dist; then
  if [[ -d "$publish/previous-dist" ]] && ! mv "$publish/previous-dist" dist; then
    trap cleanup EXIT
    echo "Restore the previous build from $publish/previous-dist" >&2
  fi
  exit 1
fi
echo "Deployed $target and restarted hachitu."
