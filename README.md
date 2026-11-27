# everyone.AI website

The new everyone.AI website: a static site built from Claude Design pages, published with GitHub Pages from this repository. It replaces the WordPress site at https://everyone.ai once the DNS is switched.

- Repository: https://github.com/Everyone-AI-Global/everyone-ai-site
- Preview: https://everyone-ai-global.github.io/everyone-ai-site/ (marked `noindex`, so Google ignores it)
- Launch plan and owners: Priya's "Website launch plan: move to everyone.ai and DNS switch" Google Sheet

This README is written for a person or for Claude Code working on the site. If you use Claude Code, open it in this folder and ask for changes in plain words ("change Julien's title on the About page", "add a news item to the Newsroom"); this file and `CLAUDE.md` tell it how the repository works.

## 1. The short version

1. Never edit `docs/` by hand. It is generated, and the next build overwrites it.
2. Make a change in one of the source files listed in section 4.
3. Rebuild: `bash .claude/skills/sync-site/deploy.sh --preview`.
4. Check that the build ends with `0 BAD` and look at the page in a browser.
5. Commit with a clear message and push to `main`. GitHub Pages publishes within a minute or two.

## 2. How it works

```
Claude Design pages ──(snapshot)──► src/*.dc.html ─┐
pages we own ─────────────────────► extra-pages/ ──┤
corrections, banners, texts ──────► *.json configs ┼──► build ──► docs/ ──► GitHub Pages
translations ─────────────────────► i18n/<lang>.json┘   (deploy.sh)   (published)
```

The pages were designed in Claude Design. Each page is a `.dc.html` file: HTML plus a small runtime (`docs/support.js`) that renders it in the browser. A snapshot of every Design page is kept in `src/` (15 pages plus `SiteHeader` and `SiteFooter`). Since the snapshot, every change has been made in this repository, not in Claude Design: the repository alone is enough to rebuild and publish the site.

The build (`deploy.sh`) turns those sources into the published site in `docs/`:

1. downloads and resizes the images the pages use, and makes the social sharing image;
2. `build.py` writes each page to `docs/<slug>/index.html` with a clean address, copies the SEO tags into the static `<head>`, applies the corrections in `page-patches.json`, the banners in `banners.json`, the descriptions in `descriptions.json`, the structured data, and wires the forms and the translation overlay;
3. updates the dates in `docs/sitemap.xml`;
4. `prerender.py` opens every page in headless Chrome and saves the rendered HTML, so search engines and visitors without JavaScript see the real content;
5. `verify.py` runs the checks (links, images, SEO tags, forms, translations...). It must end with `0 BAD`. About 8 `WARN` are expected (the launch video still hosted on WordPress, untranslated strings).

GitHub Pages serves the `docs/` folder of the `main` branch as is. There is no CI: what is pushed to `docs/` is what goes online.

## 3. Setup (once)

- macOS (the build uses the macOS `sed`), Python 3 with Pillow (`pip3 install Pillow`), Google Chrome in `/Applications` (or set `CHROME=/path/to/chrome`).
- Write access to this repository (ask an admin of Everyone-AI-Global: Laurent, Marc or Greg).
- `git clone https://github.com/Everyone-AI-Global/everyone-ai-site.git`, then run every command from the repository root.

## 4. Where to make a change

All build files live in `.claude/skills/sync-site/`.

| I want to... | Edit | Notes |
|---|---|---|
| Change a text, a name, a link or a style on a Design page | `page-patches.json` | One entry per change: `file` (the `.dc.html` page), `find` (a regular expression), `replace`, and `why`. The build prints `patch inert` if a `find` no longer matches anything: fix it. |
| Edit a page that is not from Design (Contact, legal pages, the AI Literacy report, Events, Blog...) | `extra-pages/<Page>.dc.html` | Edit the file directly. Long fragments sit in `extra-pages/fragments/` (the full Method document, About intro, Donate sections). |
| Add a new page | `extra-pages/<New>.dc.html`, then `pages.json`, `docs/sitemap.xml`, `docs/llms.txt` | Copy a similar page. Register it in all three files, or `verify.py` fails. Link to it from other pages as `New.dc.html`; the build rewrites the link. |
| Change a page banner or its title | `banners.json` | Banner images are in `docs/assets/banners/` (1455 × 190). |
| Change a page's Google description | `descriptions.json` | 150–155 characters. Add the translations too (see translations). |
| Add or replace an image | `docs/assets/` | WebP, under 150 KB. Team portraits: `docs/assets/team-<name>.webp`, 600 × 600, greyscale. |
| Change the forms, the newsletter, the donation widget, the postal address | `site-config.json` | Forms post to a Google Apps Script (source: `forms-apps-script.gs`) that writes to Céline's "Website" Google Sheet, one tab per form. The newsletter posts to MailerLite. Do not rename the Sheet tabs. |
| Fix or add a translation | `i18n/<lang>.json` | See below. |
| Old WordPress addresses | `redirects.json` | Not active yet: see section 7. |

### Translations

Languages: English (source), French, Spanish, German, Dutch, Italian, Portuguese. Chinese is switched off in `site-config.json` (`disabledLanguages`).

The site is written in English. `docs/eai-i18n.js` translates the rendered text in the browser, looking up each English text, exactly, in `i18n/<lang>.json` (`"English text": "translation"`). A text with a link or bold in the middle is one key with `\n` between the pieces, and the translation must have the same number of `\n`.

After changing English text: run the build, then `python3 .claude/skills/sync-site/extract-i18n.py` (it refreshes the list of English strings in `i18n/en.json` and lists what is untranslated), add the missing translations to each `i18n/<lang>.json`, then run the build again. A changed English sentence is a new key: its old translation no longer applies.

## 5. Making an update, step by step

```bash
git pull                                               # start from the latest version
# ... edit the source files (section 4) ...
bash .claude/skills/sync-site/deploy.sh --preview      # build + checks, about 2 minutes
python3 .claude/skills/sync-site/extract-i18n.py       # only if English text changed
python3 -m http.server -d docs 8000                    # optional: look at http://localhost:8000
git status                                             # see what changed
git add -A && git commit                               # explain what and why in the message
git push
```

Then open the preview and check the page (empty the cache with Cmd+Shift+R).

Good to know:

- If `prerender.py` reports a page it could not render, run `python3 .claude/skills/sync-site/prerender.py` again; Chrome sometimes misses one page on a cold start.
- The build may change unrelated files in `docs/` (dates in the sitemap, pre-rendered HTML). That is normal.
- Write commit messages in English, with a sentence on what was wrong and why it was changed this way.
- Videos are never committed: link to YouTube.
- Before a release, the DNS switch or a Google Ad Grants request, run the full checklist in `.claude/skills/site-release-check/SKILL.md`.

## 6. Repository map

| Path | What it is |
|---|---|
| `docs/` | The published site (generated; do not edit by hand, except `docs/assets/`, `sitemap.xml`, `llms.txt`, `robots.txt`, `404.html`) |
| `src/` | Snapshot of the Claude Design pages (read-only input of the build) |
| `.claude/skills/sync-site/` | The build: scripts, configuration files, translations, pages we own |
| `.claude/skills/site-release-check/` | Release checklist and browser audit (`audit.mjs`) |
| `CLAUDE.md` | Instructions for Claude Code |

Main scripts in `.claude/skills/sync-site/`: `deploy.sh` (runs everything), `build.py`, `prerender.py`, `verify.py`, `extract-i18n.py`, `optimize-images.py`, `make-redirects.py`. One-off scripts used for the first import from WordPress and Claude Design: `extract-pulled.py`, `port-live-content.py`, `port-live-pages.py`, `fetch-*.py`.

## 7. Going live on everyone.ai (not done yet)

Each step needs the team's go; the order is in Priya's launch plan.

1. Port the Youth Voices page from WordPress (`/youth-voices`).
2. Confirm the targets marked `pending` in `redirects.json`, then `python3 .claude/skills/sync-site/make-redirects.py --apply` writes a small redirect page for each old WordPress address that no longer exists. Without `--apply` it only prints the plan.
3. Move the launch video (`AI-Action-Summit-International-Coalition-Launch-Video.mp4`, still on WordPress) to YouTube: it stops working when WordPress goes away.
4. Build without `--preview` (removes `noindex`), add `docs/CNAME` containing `everyone.ai`, push.
5. Point the everyone.ai DNS to GitHub Pages, then turn on "Enforce HTTPS" in the repository's Pages settings.
6. Submit `https://everyone.ai/sitemap.xml` in Google Search Console, check the forms, the newsletter and the donation widget, then send the new Google Ad Grants request.

## 8. Accounts the site depends on

| Service | Used for | Account |
|---|---|---|
| GitHub (Everyone-AI-Global) | Code and hosting | Admins: Laurent, Marc, Greg |
| Google Apps Script + Google Sheet "Website" | Form submissions | Script deployed by greg@everyone.ai; Sheet owned by Céline |
| MailerLite (account 1141313) | Newsletter signup | Same account as the WordPress site |
| Givebutter | Donations | Same account as the WordPress site |
| YouTube | Embedded videos | Videos are embedded from YouTube, never stored in the repository |
