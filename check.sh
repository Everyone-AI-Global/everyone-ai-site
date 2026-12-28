#!/usr/bin/env bash
# check.sh — the full check to run before every push. Exits non-zero if anything fails.
#
#   bash check.sh                      # build + all gates + browser audit of every page
#   bash check.sh --pages about,index  # same, browser audit limited to some pages
#   bash check.sh --skip-build         # audit the current docs/ without rebuilding
#
# 1. deploy.sh: rebuilds docs/ as served on https://everyone.ai (no --preview: that flag
#    marks every page noindex and must not be pushed) and runs verify.py (links, images, SEO head:
#    title, description, canonical, hreflang, og/twitter tags, JSON-LD, sitemap, llms.txt,
#    forms, translations). Must end with 0 BAD.
# 2. audit.mjs: opens every page in headless Chrome on desktop (1280 px, English) and on two
#    phones (390 px French, 360 px German) and fails on horizontal overflow, H1 count, broken
#    or unlabeled images, text under 12 px, console errors, failed requests, dead links and
#    anchors, layout shift (CLS) over 0.1. Warns on LCP over 2.5 s and generic button labels.
# Needs macOS (or Windows with Git Bash), Python 3 + Pillow, Google Chrome, Node 22+.
# Takes about 10-15 minutes.
set -euo pipefail
export PYTHONUTF8=1
cd "$(dirname "${BASH_SOURCE[0]}")"

BUILD=1; AUDIT_ARGS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --skip-build) BUILD=0 ;;
    --pages) AUDIT_ARGS+=(--pages "$2"); shift ;;
    *) echo "ERROR: unknown argument '$1'"; exit 1 ;;
  esac
  shift
done

if [ "$BUILD" = 1 ]; then
  echo "==> build and verify gates"
  bash .claude/skills/sync-site/deploy.sh | tee /tmp/eai-deploy.log
  if grep -q '  BAD:' /tmp/eai-deploy.log; then echo "FAILED: verify.py reported BAD items (see above)"; exit 1; fi
fi

echo "==> browser audit, desktop and mobile"
SRV="$(mktemp -d)"; ln -s "$PWD/docs" "$SRV/everyone-ai-site"
PORT=8791
(cd "$SRV" && exec python3 -m http.server "$PORT" >/dev/null 2>&1) &
PID=$!
trap 'rc=$?; kill $PID 2>/dev/null; wait $PID 2>/dev/null || true; rm -rf "$SRV"; exit $rc' EXIT
sleep 1
node .claude/skills/site-release-check/audit.mjs "http://127.0.0.1:$PORT/everyone-ai-site/" "${AUDIT_ARGS[@]+"${AUDIT_ARGS[@]}"}"
echo "==> all checks passed: review the WARN lines above, then commit and push"
