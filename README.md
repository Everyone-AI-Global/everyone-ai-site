# everyone.AI website

The new everyone.AI website: a static site built from Claude Design pages, published with GitHub Pages from this repository. It replaces the WordPress site at https://everyone.ai once the DNS is switched.

- Repository: https://github.com/Everyone-AI-Global/everyone-ai-site
- Preview: https://everyone-ai-global.github.io/everyone-ai-site/ (marked `noindex`, so Google ignores it)
- Launch plan and owners: Priya's "Website launch plan: move to everyone.ai and DNS switch" Google Sheet, https://docs.google.com/spreadsheets/d/1Szdpxj1AnWOmRJvowADpMgclZe_4dcqeM8W-Rfu59zk/edit (tabs Plan, People, FR Review; each owner fills the Target date and Status of their rows)
- Form submissions: HubSpot (account 245570410, one form per site form, setup in `.claude/skills/sync-site/hubspot-setup.md`), and in parallel until HubSpot is proven the "Website" Google Sheet, https://docs.google.com/spreadsheets/d/12oYjhGv2smQTa8_1Fy1-M18GRI_0-IFbsZbo78k8E38/edit (owned by Céline; one tab per form plus a Summary tab; do not rename the tabs, the site writes to them by name)

This README is written for a person or for Claude Code working on the site. If you use Claude Code, open it in this folder and ask for changes in plain words ("change Julien's title on the About page", "add a news item to the Newsroom"); this file and `CLAUDE.md` tell it how the repository works. Two Claude Code skills ship with the repository and load automatically: `sync-site` (how to make a change, rebuild, translate, validate and publish) and `site-release-check` (the full release checklist: verify gates, browser audit on desktop and phones, performance, Google Ad Grants requirements, forms, donations). They are the same procedures Greg used to build and check the site.

## 1. The short version

1. `git pull`, then never edit `docs/` by hand: it is generated, and the next build overwrites it.
2. Make a change in one of the source files listed in section 4.
3. Run the full check: `bash check.sh`. It rebuilds the site and validates it before anything is published: SEO, links, images, forms, translations, and every page on desktop and on two phone sizes. It must end with "all checks passed".
4. Look at the changed page in a browser, on desktop and in the phone view.
5. Commit with a clear message and push to `main`. GitHub Pages publishes within a minute or two. Never push without step 3.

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

- macOS or Windows, Python 3 with Pillow (`pip3 install Pillow`), Node 22 or later (for the browser audit), Google Chrome. The scripts find Chrome in its usual place on macOS, Windows and Linux; set `CHROME=/path/to/chrome` if it is elsewhere.
- On Windows, also install Git for Windows, which brings Git Bash: `winget install Git.Git` and `winget install OpenJS.NodeJS.LTS`, then `python -m pip install --user Pillow`. Run the `bash ...` commands from Git Bash, or from PowerShell as `& "C:\Program Files\Git\bin\bash.exe" check.sh`. Plain `bash` in PowerShell is usually the WSL launcher, which does not work for this build. Set `PYTHONUTF8=1` when you run a Python script directly, such as `extract-i18n.py`; `deploy.sh` and `check.sh` set it themselves.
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
| Change the forms, the newsletter, the donation widget, the postal address | `site-config.json` | Forms post from the visitor's browser to HubSpot, one HubSpot form per site form (`hubspot` block; setup and IDs: `hubspot-setup.md`). They also post to a Google Apps Script (source: `forms-apps-script.gs`) that writes to Céline's "Website" Google Sheet, one tab per form, while `formEndpoint` is set. The newsletter posts to HubSpot once its form ID is set, to MailerLite until then. The same file loads the HubSpot tracking code and its cookie banner. Do not rename the Sheet tabs. |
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
bash .claude/skills/sync-site/deploy.sh --preview      # quick build while you work, about 2 minutes
python3 .claude/skills/sync-site/extract-i18n.py       # only if English text changed (then add translations, rebuild)
python3 -m http.server -d docs 8000                    # optional: look at http://localhost:8000
bash check.sh                                          # MANDATORY before every push: full check, 10-15 minutes
git status                                             # see what changed
git add -A && git commit                               # explain what and why in the message
git push
```

Then open the preview and check the page (empty the cache with Cmd+Shift+R).

### The full check (`check.sh`), before every publication

`bash check.sh` runs, in order:

1. **Build and gates** (`deploy.sh --preview`, ending with `verify.py`): every page has one title, a 150–155 character description, a canonical address, language alternates (hreflang), sharing tags (og/twitter) and structured data (JSON-LD); the sitemap and `llms.txt` list every page; no broken internal link or image; images under 150 KB; forms and translations wired. Any `BAD` stops the check.
2. **Browser audit** (`audit.mjs`, headless Chrome): every page at 1280 px (desktop, English), 390 px (phone, French) and 360 px (small phone, German). It fails on content wider than the screen, a page without exactly one H1, broken images or images without a description, text smaller than 12 px, console errors, failed requests, dead links or anchors, and layout shift (CLS) over 0.1. It warns on slow main content (LCP over 2.5 s) and vague button labels.

Options: `--pages about,index` limits the browser audit to some pages (fine for a small change, but run the full check before a release); `--skip-build` audits the current `docs/` without rebuilding. Read every `WARN` line before pushing. Before a release, the DNS switch or a Google Ad Grants request, also go through the manual parts of `.claude/skills/site-release-check/SKILL.md` (PageSpeed, donation widget, Ad Grants policy).

Good to know:

- If `prerender.py` reports a page it could not render, run `python3 .claude/skills/sync-site/prerender.py` again; Chrome sometimes misses one page on a cold start.
- The build may change unrelated files in `docs/` (dates in the sitemap, pre-rendered HTML). That is normal.
- Write commit messages in English, with a sentence on what was wrong and why it was changed this way.
- Videos are never committed: link to YouTube.

## 6. Repository map

| Path | What it is |
|---|---|
| `docs/` | The published site (generated; do not edit by hand, except `docs/assets/`, `sitemap.xml`, `llms.txt`, `robots.txt`, `404.html`) |
| `src/` | Snapshot of the Claude Design pages (read-only input of the build) |
| `.claude/skills/sync-site/` | The build: scripts, configuration files, translations, pages we own |
| `.claude/skills/site-release-check/` | Release checklist and browser audit (`audit.mjs`) |
| `check.sh` | The full check to run before every push |
| `CLAUDE.md` | Instructions for Claude Code |

Main scripts in `.claude/skills/sync-site/`: `deploy.sh` (runs everything), `build.py`, `prerender.py`, `verify.py`, `extract-i18n.py`, `optimize-images.py`, `make-redirects.py`. One-off scripts used for the first import from WordPress and Claude Design: `extract-pulled.py`, `port-live-content.py`, `port-live-pages.py`, `fetch-*.py`.

## 7. Going live on everyone.ai (not done yet)

Each step needs the team's go; the order is in Priya's launch plan.

1. Confirm the targets marked `pending` in `redirects.json`, then `python3 .claude/skills/sync-site/make-redirects.py --apply` writes a small redirect page for each old WordPress address that no longer exists. Without `--apply` it only prints the plan.
2. Move the launch video (`AI-Action-Summit-International-Coalition-Launch-Video.mp4`, still on WordPress) to YouTube: it stops working when WordPress goes away.
3. Build without `--preview` (removes `noindex`), add `docs/CNAME` containing `everyone.ai`, push.
4. Switch the DNS (next section), then turn on "Enforce HTTPS" in the repository's Pages settings.
5. Submit `https://everyone.ai/sitemap.xml` in Google Search Console, check the forms, the newsletter and the donation widget, then send the new Google Ad Grants request.

### DNS transfer

The domain stays where it is: only the records that say where the website lives change. Nothing is transferred to another registrar.

**Current records** (read on 27 Nov 2026 from `ns1.bluehost.com`; check again before the switch with `dig everyone.ai A` and `dig www.everyone.ai`):

| Name | Type | Value | Role |
|---|---|---|---|
| `everyone.ai` | NS | `ns1.bluehost.com`, `ns2.bluehost.com` | The DNS is managed at Bluehost (also the WordPress host) |
| `everyone.ai` | A | `162.241.30.119` (TTL 14400 s = 4 h) | WordPress server at Bluehost: **this is what changes** |
| `www.everyone.ai` | CNAME | `everyone.ai` (TTL 4 h) | **Changes too** |
| `everyone.ai` | MX | `aspmx.l.google.com` and the four `alt*.aspmx.l.google.com` | Google Workspace email: **do not touch** |
| `everyone.ai` | TXT | SPF (HubSpot), `mailerlite-domain-verification=…`, `anthropic-domain-verification-…` | Email sending and service verifications: **do not touch** |

**Steps**, by whoever has the Bluehost account (Laurent in the launch plan), with Greg on the GitHub side:

1. **Two days before (optional but recommended):** in GitHub, Everyone-AI-Global → Settings → Pages → "Add a domain", verify `everyone.ai` (GitHub gives a TXT record to add at Bluehost). This stops anyone else from claiming the domain on GitHub Pages.
2. **The day before:** lower the TTL of the `everyone.ai` A record and the `www` CNAME from 14400 to 300 seconds, so the switch, or a rollback, takes effect in minutes instead of hours.
3. **Back up WordPress** (launch plan row 14) and keep the Bluehost hosting running: it is the rollback.
4. **On the day, GitHub side:** build without `--preview`, add `docs/CNAME` containing `everyone.ai`, run `bash check.sh`, push. In the repository, Settings → Pages → Custom domain shows `everyone.ai`.
5. **On the day, Bluehost side:** replace the `everyone.ai` A record with the four GitHub Pages addresses, add the four AAAA (IPv6) records, and point `www` to the organization's GitHub Pages host:

   | Name | Type | Value |
   |---|---|---|
   | `everyone.ai` (`@`) | A | `185.199.108.153` |
   | `everyone.ai` (`@`) | A | `185.199.109.153` |
   | `everyone.ai` (`@`) | A | `185.199.110.153` |
   | `everyone.ai` (`@`) | A | `185.199.111.153` |
   | `everyone.ai` (`@`) | AAAA | `2606:50c0:8000::153` |
   | `everyone.ai` (`@`) | AAAA | `2606:50c0:8001::153` |
   | `everyone.ai` (`@`) | AAAA | `2606:50c0:8002::153` |
   | `everyone.ai` (`@`) | AAAA | `2606:50c0:8003::153` |
   | `www` | CNAME | `everyone-ai-global.github.io` |

   Leave the MX and TXT records exactly as they are. Check these addresses against GitHub's documentation ("Managing a custom domain for your GitHub Pages site") on the day.
6. **Check:** `dig everyone.ai A` returns the four `185.199.x.153` addresses; https://everyone.ai opens the new site; https://www.everyone.ai redirects to it. Once GitHub shows the certificate as issued (from a few minutes to an hour), tick "Enforce HTTPS". Send a test email to an @everyone.ai address to confirm mail still works.
7. **Rollback**, if something is wrong: put back the A record `162.241.30.119` and the `www` CNAME `everyone.ai`. With the TTL at 300 s, WordPress is back within minutes.
8. **A week later:** raise the TTL back to 14400 s. Decide when to close the WordPress hosting (launch plan row 20), but not before the old PDFs and videos still linked from `everyone.ai/wp-content/…` are all in the repository or on YouTube.

## 8. Accounts the site depends on

| Service | Used for | Account |
|---|---|---|
| GitHub (Everyone-AI-Global) | Code and hosting | Admins: Laurent, Marc, Greg |
| Google Apps Script + Google Sheet "Website" ([link](https://docs.google.com/spreadsheets/d/12oYjhGv2smQTa8_1Fy1-M18GRI_0-IFbsZbo78k8E38/edit)) | Form submissions | Script bound to the Sheet (Extensions → Apps Script); ask Greg or Céline for access |
| HubSpot (account 245570410, "everyone.AI") | Form submissions, newsletter, tracking code and cookie banner | Setup: `.claude/skills/sync-site/hubspot-setup.md`; needs a HubSpot super admin |
| MailerLite (account 1141313) | Newsletter signup until the HubSpot Newsletter form is live | Same account as the WordPress site; export the list into HubSpot on the switch day |
| Givebutter | Donations | Same account as the WordPress site |
| YouTube | Embedded videos | Videos are embedded from YouTube, never stored in the repository |
