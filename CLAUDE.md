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

## Production and staging

There are two sites. Know which one a request is about before you publish anything.

| | Production | Staging |
|---|---|---|
| Address | https://everyone.ai | https://everyone-ai-global.github.io/everyone-ai-site-staging/ |
| Repository | `Everyone-AI-Global/everyone-ai-site`, branch `main`, folder `docs/` | `Everyone-AI-Global/everyone-ai-site-staging` (build output only, never edited by hand) |
| How it is published | `git push origin main`, after `bash check.sh` passes | `bash staging.sh`, from any branch |
| Google | Indexed | Every page `noindex` |
| Who sees it | Everyone | Anyone with the link; use it to show a change to the team before it goes live |

How to work:

1. `git pull`, then create a branch for the change: `git checkout -b <short-name>`. Do not work on `main` for anything that needs a review.
2. Make the change in the sources, build with `bash .claude/skills/sync-site/deploy.sh`, look at it locally (`python3 -m http.server -d docs 8000`).
3. Commit on the branch, then run `bash staging.sh`. It builds the last commit in a temporary folder with `--preview`, removes `docs/CNAME` and force-pushes the result to the staging repository. It does not change your working tree, your branch or production. Uncommitted changes are not published.
4. Give the staging address to the person who asked, and wait for their go.
5. To go live: merge the branch into `main` (`git checkout main && git pull && git merge <short-name>`), run `bash check.sh`, and push `main` only with the go of the person you work with. Check https://everyone.ai afterwards (Cmd+Shift+R).

Rules:

- Staging shows the last thing anyone published there: it is shared by the whole team and each `staging.sh` run replaces the previous one. Say what you published and from which branch.
- Never push to the staging repository by hand, never add a `CNAME` to it, and never copy a staging build (`--preview`) into `main`.
- Forms, the newsletter box and the donation widget on staging are the real ones: do not submit them there either.
- A small, low-risk fix (a typo, a link) may go straight to `main` after `check.sh` if the person you work with asks for it; anything visible or structural goes through staging first.
- If production is broken after a push, revert the commit on `main` (`git revert <sha>`, then `check.sh`, then push). Do not touch the DNS: it is managed in EuroDNS by Greg.
