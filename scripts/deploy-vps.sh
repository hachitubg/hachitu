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

stage=$(mktemp -d "$git_dir/hachitu-release.XXXXXX")
cleanup() {
  git worktree remove --force "$stage" 9>&- || echo "Could not remove staging worktree: $stage" >&2
}
trap cleanup EXIT
git worktree add --detach "$stage" "$target"
(
  cd "$stage"
  CI=true pnpm install --frozen-lockfile
  pnpm build:deploy
  test -s dist/index.html
)

# Build first so a failed build does not touch the live checkout or served files.
git merge --ff-only "$target"
CI=true pnpm install --frozen-lockfile
pm2 restart hachitu
curl --fail --silent --show-error --max-time 5 --retry 5 --retry-delay 1 \
  --retry-connrefused http://127.0.0.1:3001/api/health > /dev/null

if [[ -d dist ]]; then mv dist "$stage/previous-dist"; fi
if ! mv "$stage/dist" dist; then
  if [[ -d "$stage/previous-dist" ]]; then mv "$stage/previous-dist" dist; fi
  exit 1
fi
echo "Deployed $target and restarted hachitu."
