#!/usr/bin/env python3
"""Builds static/fusion-tables.json (names only) from the FusionER catalog.
Usage: python scripts/build-table-index.py [path-or-url-to-catalog.json]
Output: {"v":1,"mods":["AP",...],"n":["AP_INVOICES_ALL",...],"t":"TTV...","m":[0,0,1...]}  (parallel arrays)
Descriptions and URLs are intentionally NOT copied (they are Oracle documentation text)."""
import json, sys, urllib.request, os
src = sys.argv[1] if len(sys.argv) > 1 else "https://raw.githubusercontent.com/pvsairam/FusionER/HEAD/public/data/catalog.json"
raw = urllib.request.urlopen(src).read() if src.startswith("http") else open(src, "rb").read()
rows = json.loads(raw)                       # [name, T|V, module, pillar, colCount, pk[], url, ?, ?, desc]
rows.sort(key=lambda r: r[0])
mods = sorted({r[2] for r in rows}); mi = {m: i for i, m in enumerate(mods)}
out = {"v": 1, "mods": mods, "n": [r[0] for r in rows], "t": "".join(r[1] for r in rows), "m": [mi[r[2]] for r in rows]}
dst = os.path.join(os.path.dirname(__file__), "..", "static", "fusion-tables.json")
with open(dst, "w", encoding="utf-8") as f: json.dump(out, f, separators=(",", ":"))
print(len(rows), "objects,", len(mods), "modules ->", os.path.getsize(dst) // 1024, "KB")
