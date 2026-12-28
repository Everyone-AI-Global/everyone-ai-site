---
name: sync-site
description: Change, rebuild and publish the everyone.AI website in this repository (Everyone-AI-Global/everyone-ai-site, GitHub Pages from main:/docs). Use for any edit to the site — a text, a name or title on the About page, a link, a banner, a new page, an image, a form setting, a translation — and for rebuilding, checking and publishing it. Triggers: "change the site", "update the About page", "add a page", "fix a translation", "rebuild the site", "publish", "deploy", "mets à jour le site", "modifie la page", "corrige la traduction", "publie".
---

# sync-site — change and publish the everyone.AI website

The full explanation is in `README.md` at the repository root; read it once. This file is the working procedure.

## 0. Before anything

1. `git pull` from the repository root. If it fails, or `git status` shows changes you did not make, stop and ask.
2. Never edit generated files in `docs/` (page `index.html`, `eai-*.js`, `docs/i18n/`): the next build overwrites them. The only hand-edited files under `docs/` are `docs/assets/`, `sitemap.xml`, `llms.txt`, `robots.txt`, `404.html`.

## 1. Find where the change goes

| Change | File (in `.claude/skills/sync-site/` unless stated) |
|---|---|
| Text, name, link or style on a Claude Design page (`src/*.dc.html`) | `page-patches.json`: add `{"file": "<Page>.dc.html", "why": "...", "find": "<regex, re.S>", "replace": "..."}`. Read the page in `src/` first to write an exact `find`. |
| A page we own (Contact, legal pages, AI Literacy report, Youth Voices, Events, Blog, Workshop, AIA Info) | `extra-pages/<Page>.dc.html` directly; long blocks in `extra-pages/fragments/` (the Method document is `fragments/method-document.html`). |
| New page | copy a similar file in `extra-pages/`, then add it to `pages.json`, `docs/sitemap.xml` and `docs/llms.txt` (verify fails otherwise). Link to it from other pages as `<Page>.dc.html`. |
| Banner image or title | `banners.json` (images in `docs/assets/banners/`, 1455 × 190). |
| Google description of a page | `descriptions.json` (150–155 characters), plus its translations. |
| Image | `docs/assets/` (WebP, ≤ 1600 px, < 150 KB; team portraits 600 × 600 greyscale). |
| Forms, newsletter, donation, address | `site-config.json` (forms → HubSpot, one form per site form, `hubspot-setup.md`; in parallel → Apps Script `forms-apps-script.gs` → Google Sheet "Website"; newsletter → HubSpot once its form ID is set, MailerLite until then). |
| Translation | `i18n/<lang>.json` for fr, es, de, nl, it, pt. |
| Old WordPress address | `redirects.json` — `deploy.sh` writes the redirect pages after every build (`make-redirects.py --apply`). |

## 2. Build

```bash
bash .claude/skills/sync-site/deploy.sh
```

Read the output: `patch inert (<page>)` means a `find` no longer matches — fix it. `verify.py` (last step) must end with no `BAD`.

## 3. Translations, whenever English text changed

1. `python3 .claude/skills/sync-site/extract-i18n.py` refreshes `i18n/en.json` and prints how many strings each language misses.
2. For each of fr, es, de, nl, it, pt, add `"English text": "translation"` to `i18n/<lang>.json` (keep the file's order, indent 1, trailing newline). Keys are the exact rendered English; a text with a link or bold inside is one key with `\n` between the pieces, and the translation must have the same number of `\n`.
3. Keep brand names unchanged: everyone.AI, AïA, AïA Safety Builder, CALIBER, SRL4Children, iRAISE, #BeneficialAIforChildren. French: formal "vous"; German "Sie"; Spanish "usted"; Portuguese European-neutral.
4. Build again (step 2): the build only publishes translations of strings present in the catalog.

## 4. Validate before publishing — mandatory

```bash
bash check.sh
```

It rebuilds, runs the verify gates (SEO head, sitemap, links, images, forms, translations) and the browser audit (`.claude/skills/site-release-check/audit.mjs`) of every page at 1280 px (desktop), 390 px and 360 px (phones). It must end with "all checks passed". Read and report every `WARN`. Then look at the changed page yourself on desktop and in a phone-sized window. For a release, the DNS switch or a Google Ad Grants request, also run the `site-release-check` skill.

## 5. Show the change on staging (anything visible or structural)

Work on a branch, commit, then:

```bash
bash staging.sh
```

It builds the last commit with `--preview` in a temporary folder and publishes it to https://everyone-ai-global.github.io/everyone-ai-site-staging/ (repository `Everyone-AI-Global/everyone-ai-site-staging`, every page `noindex`). Production and your working tree are not changed; uncommitted changes are not published. Staging is shared: each run replaces the previous build. Give the address to the person who asked and wait for their go. Do not submit forms on staging: they are the real ones.

## 6. Publish to production

Commit in English with a body that says what was wrong, why it was fixed this way and what was checked; push to `main` only when the person you work with has agreed. GitHub Pages publishes in one to two minutes: open https://everyone.ai/ (Cmd+Shift+R) and check the page.

## Never

- Submit the site's forms or subscribe a real address to MailerLite or HubSpot while testing (they write to the team's real Sheet, list and CRM). To probe MailerLite, post an invalid email. Test HubSpot only against the "Website - Test" form, in a build that is never pushed.
- Commit videos (link to YouTube instead).
- Push a build made with `--preview`, or remove `docs/CNAME`: the site is live on https://everyone.ai since 28 Dec 2026, and `--preview` marks every page `noindex`.
