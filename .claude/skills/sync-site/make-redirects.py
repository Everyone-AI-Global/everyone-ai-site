#!/usr/bin/env python3
"""Write redirect pages for old WordPress addresses listed in redirects.json.

    python3 .claude/skills/sync-site/make-redirects.py            # dry run: print the plan
    python3 .claude/skills/sync-site/make-redirects.py --apply    # write docs/<old>/index.html

Not part of deploy.sh on purpose: the redirects go live only at the DNS switch. --apply
refuses to run while an entry is still 'pending' or 'port', unless --force is given.
Each page is a meta refresh plus a canonical link, which search engines treat as a
permanent redirect, and a plain link for anyone with refresh disabled. Paths are relative
so the pages also work on the github.io preview.
"""
import html, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.environ.get("EAI_DOCS") or os.path.join(HERE, "..", "..", "..", "docs")
SITE = "https://everyone.ai/"

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved — everyone.AI</title>
<link rel="canonical" href="{canon}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={rel}">
</head>
<body>
<p>This page has moved to <a href="{rel}">{canon}</a>.</p>
</body>
</html>
"""


def main():
    apply = "--apply" in sys.argv
    force = "--force" in sys.argv
    conf = json.load(open(os.path.join(HERE, "redirects.json"), encoding="utf-8"))["redirects"]
    blocked = [k for k, v in conf.items() if v["status"] != "ready"]
    for old, v in conf.items():
        print("%-8s /%s/ -> %s" % (v["status"], old, ("/" + v["to"]) if v["to"] else "(port the page)"))
    if not apply:
        print("dry run: nothing written")
        return
    if blocked and not force:
        sys.exit("refusing --apply: not ready: %s (confirm them in redirects.json, or pass --force)" % ", ".join(blocked))
    for old, v in conf.items():
        if not v["to"]:
            continue
        depth = old.count("/") + 1
        rel = "../" * depth + v["to"]
        out = os.path.join(DOCS, old, "index.html")
        if os.path.exists(out) and "<title>Moved — everyone.AI</title>" not in open(out, encoding="utf-8").read():
            sys.exit("refusing to overwrite a real page: docs/%s/index.html" % old)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "w", encoding="utf-8").write(PAGE.format(canon=html.escape(SITE + v["to"]), rel=html.escape(rel)))
        print("wrote docs/%s/index.html" % old)


if __name__ == "__main__":
    main()
