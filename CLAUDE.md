# Instructions for Claude Code

Read `README.md` first: it explains how the site is built and where each kind of change goes.

Rules for this repository:

- Never edit generated files in `docs/` by hand (page `index.html` files, `eai-*.js`, `docs/i18n/`). Change the sources in `.claude/skills/sync-site/` (`page-patches.json`, `extra-pages/`, `banners.json`, `descriptions.json`, `site-config.json`, `i18n/<lang>.json`) or `docs/assets/`, then run `bash .claude/skills/sync-site/deploy.sh --preview`.
- A change is done only when `verify.py` (the last step of `deploy.sh`) ends with `0 BAD` and the page has been checked in a browser. Read every `WARN`.
- When English text changes, run `extract-i18n.py` after the build, add the translations for fr, es, de, nl, it, pt in `i18n/<lang>.json` (same number of `\n` as the English key), then build again.
- Keep the brand names as they are: everyone.AI, AïA, AïA Safety Builder, CALIBER, SRL4Children, iRAISE.
- Do not submit the site's forms or subscribe addresses to MailerLite while testing: they write to the team's real Sheet and list.
- Never commit videos. Keep images in WebP under 150 KB.
- Do not add `docs/CNAME`, remove `--preview`, or run `make-redirects.py --apply` without an explicit go: those steps switch the live everyone.ai site.
- Commit messages in English, with a body that says what was wrong, why it was fixed this way, and what was checked. Ask before pushing unless the person you work with has said otherwise.
