#!/usr/bin/env bash
# staging.sh — publish the current commit to the staging site, without touching production.
#
#   bash staging.sh            # publish HEAD (commit your changes first, on any branch)
#
# Staging site:  https://everyone-ai-global.github.io/everyone-ai-site-staging/
# Staging repo:  Everyone-AI-Global/everyone-ai-site-staging (branch main, folder /docs)
#
# Why a second repository: GitHub Pages publishes one branch per repository, and this
# repository's main branch is the live https://everyone.ai site.
#
# What it does: checks out HEAD in a temporary git worktree, builds it there with
# --preview (every page noindex, so Google ignores staging), removes docs/CNAME (the custom
# domain belongs to production only) and force-pushes the result to the staging repository.
# Your working tree, your branch and production are not changed. Uncommitted changes are
# NOT published: commit them first.
#
# Forms on staging post to the real HubSpot forms, Google Sheet and newsletter list:
# do not submit them. The HubSpot tracking code does not load on the staging host.
# Needs the same tools as deploy.sh (Python 3 + Pillow, Google Chrome). Takes 2-3 minutes.
set -euo pipefail
export PYTHONUTF8=1
cd "$(dirname "${BASH_SOURCE[0]}")"

STAGING_URL="https://github.com/Everyone-AI-Global/everyone-ai-site-staging.git"
SITE="https://everyone-ai-global.github.io/everyone-ai-site-staging/"

if [ -n "$(git status --porcelain)" ]; then
  echo "NOTE: uncommitted changes are not published to staging (only the last commit is)."
fi
SHA="$(git rev-parse --short HEAD)"
BRANCH="$(git symbolic-ref --short -q HEAD || echo detached)"
WT="$(mktemp -d)/site"
trap 'git worktree remove --force "$WT" 2>/dev/null || true' EXIT

echo "==> checking out $BRANCH@$SHA in a temporary folder"
git worktree add --detach -q "$WT" HEAD

echo "==> building with --preview (noindex)"
bash "$WT/.claude/skills/sync-site/deploy.sh" --preview | tee /tmp/eai-staging.log
if grep -q '  BAD:' /tmp/eai-staging.log; then echo "FAILED: verify.py reported BAD items (see above)"; exit 1; fi

echo "==> publishing to the staging repository"
rm -f "$WT/docs/CNAME"
git -C "$WT" add -A .
git -C "$WT" commit -q -m "Staging build of $BRANCH@$SHA

Built by staging.sh with deploy.sh --preview (every page noindex) and without
docs/CNAME. This repository only holds staging builds: never edit it by hand."
git -C "$WT" push -q --force "$STAGING_URL" HEAD:refs/heads/main
echo "==> published $BRANCH@$SHA: $SITE (GitHub Pages needs one to two minutes; Cmd+Shift+R)"
