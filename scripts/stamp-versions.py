#!/usr/bin/env python3
"""Cache-busting (Dec 8): give every local <script src="x.js"> and <link href="x.css"> in www/index.html a ?v=<stamp>,
so a browser never runs a new index.html with an old cached board.js (GitHub Pages caches files for ~10 min).
Run before each commit that changes www/*.js:  python3 scripts/stamp-versions.py  (the Pages workflow runs it too)."""
import re, sys, time, pathlib, subprocess
p = pathlib.Path(__file__).resolve().parent.parent / "www" / "index.html"
stamp = sys.argv[1] if len(sys.argv) > 1 else time.strftime("%Y%m%d%H%M%S")
s = p.read_text()
s2 = re.sub(r'((?:src|href)="(?!https?:|//|vendor/)[^"?]+\.(?:js|css))(?:\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={stamp}"', s)
p.write_text(s2)
print("stamped", len(re.findall(r'\?v=' + re.escape(stamp), s2)), "files with", stamp)
