# Instructions for Claude Code

Read `README.md` first: it explains how the site is built and where each kind of change goes.

Rules for this repository:

- Before any work, start with `git pull` (from the repository root). Several people change this site: working on an old copy leads to conflicts or to overwriting someone else's change. If `git pull` fails or the working tree has uncommitted changes you did not make, stop and ask before going further.
- Never edit generated files in `docs/` by hand (page `index.html` files, `eai-*.js`, `docs/i18n/`). Change the sources in `.claude/skills/sync-site/` (`page-patches.json`, `extra-pages/`, `banners.json`, `descriptions.json`, `site-config.json`, `i18n/<lang>.json`) or `docs/assets/`, then run `bash .claude/skills/sync-site/deploy.sh`.
- Before every commit that will be pushed, run the full check from the repository root: `bash check.sh`. It rebuilds the site, runs the verify gates (SEO head, sitemap, links, images, forms, translations) and the browser audit of every page on desktop (1280 px) and phones (390 and 360 px). Never push if it fails. Read every `WARN` and report them. A change is done only when `check.sh` passes and the changed page has been looked at on desktop and mobile.
- When English text changes, run `extract-i18n.py` after the build, add the translations for fr, es, de, nl, it, pt in `i18n/<lang>.json` (same number of `\n` as the English key), then build again.
- Keep the brand names as they are: everyone.AI, AïA, AïA Safety Builder, CALIBER, SRL4Children, iRAISE.
- Do not submit the site's forms or subscribe addresses to MailerLite or HubSpot while testing: they write to the team's real Sheet, list and CRM. Test HubSpot only against the "Website - Test" form (see `hubspot-setup.md`) in a build that is never pushed.
- Never commit videos. Keep images in WebP under 150 KB.
- The site has been live on https://everyone.ai since 28 Dec 2026 (GitHub Pages, custom domain in `docs/CNAME`). Never push a build made with `--preview` (it marks every page `noindex`) and never remove `docs/CNAME`: either takes the live site out of Google or offline.
- Commit messages in English, with a body that says what was wrong, why it was fixed this way, and what was checked. Ask before pushing unless the person you work with has said otherwise.
