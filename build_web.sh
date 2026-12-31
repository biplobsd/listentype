#!/usr/bin/env bash
# Stage the shared web app for static hosting (GitHub Pages).
# Usage: bash build_web.sh [OUT_DIR]   (VERSION_NAME overrides app/build.gradle)
set -euo pipefail
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
OUT=${1:-"$ROOT/_site"}
SRC="$ROOT/app/src/main/assets"
VN=${VERSION_NAME:-$(grep -oP 'versionName\s*\K[^\s]+' "$ROOT/app/build.gradle" | head -1 | tr -d '"')}

rm -rf "$OUT"
mkdir -p "$OUT"
cp "$SRC/index.html" "$SRC/ui.css" "$SRC/ui.js" "$SRC/content.json" "$SRC/icon.png" "$OUT/"
cp -r "$SRC/voice" "$OUT/voice"
touch "$OUT/.nojekyll"

python3 - "$OUT/index.html" "$VN" "$ROOT/store/privacy-policy.md" "$OUT/privacy.html" <<'PY'
import html, pathlib, re, sys

index = pathlib.Path(sys.argv[1])
ver = sys.argv[2]
page = index.read_text(encoding="utf-8")
page = re.sub(r'[ \t]*<script src="android-bridge\.js"></script>\r?\n?', '', page, count=1)
if ver:
    page = page.replace(
        '<meta name="viewport"',
        '<meta name="lt-version" content="%s">\n<meta name="viewport"' % html.escape(ver, quote=True),
        1,
    )
index.write_text(page, encoding="utf-8")

policy = pathlib.Path(sys.argv[3])
out = pathlib.Path(sys.argv[4])
if policy.is_file():
    def inline(text):
        return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', html.escape(text))

    blocks = []
    for line in policy.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith('## '):
            blocks.append('<h2>%s</h2>' % inline(line[3:]))
        elif line.startswith('# '):
            blocks.append('<h1>%s</h1>' % inline(line[2:]))
        else:
            blocks.append('<p>%s</p>' % inline(line))
    body = '\n'.join(blocks)
    out.write_text(
        '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<link rel="icon" type="image/png" href="icon.png">'
        '<title>Privacy Policy: Listen &amp; Type</title>'
        '<style>body{max-width:720px;margin:0 auto;padding:24px 16px;'
        'font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;'
        'background:#f7f6f2;color:#1d1d1b}h1{font-size:26px}h2{font-size:19px;margin-top:24px}'
        'a{color:#2563eb}@media(prefers-color-scheme:dark){body{background:#161616;color:#ecdcb4}'
        'a{color:#6b9bff}}</style></head><body>\n%s\n'
        '<p><a href="./">Back to Listen &amp; Type</a></p></body></html>\n' % body,
        encoding="utf-8",
    )
PY

echo "OK web -> $OUT (v$VN)"
