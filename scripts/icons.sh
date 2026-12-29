#!/bin/sh
# Remakes web/icons.tsv from a Lucide release: name, words to find it by, and the drawing, one icon to a line.
# Usage: scripts/icons.sh 1.91.0
set -eu
cd "$(dirname "$0")/.."
version="$1"
at=$(mktemp -d); trap 'rm -rf "$at"' EXIT
about=$(curl -fsS "https://registry.npmjs.org/lucide-static/$version")
curl -fsS "$(printf %s "$about" | jq -r .dist.tarball)" -o "$at/icons.tgz"
want=$(printf %s "$about" | jq -r .dist.integrity)
got="sha512-$(openssl dgst -sha512 -binary "$at/icons.tgz" | openssl base64 -A)"
[ "$want" = "$got" ] || { echo "The download isn't what npm published." >&2; exit 1; }
mkdir "$at/x"; tar -xzf "$at/icons.tgz" -C "$at/x"
python3 -I - "$at/x/package" web/icons.tsv <<'P'
import json, pathlib, re, sys
root, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
tags = json.loads((root / "tags.json").read_text())
shape = re.compile(r'<(path|circle|rect|line|polyline|polygon|ellipse)((?: [a-z0-9]+="[A-Za-z0-9 .,#-]*")*) ?/>')
lines = []
for f in sorted((root / "icons").glob("*.svg")):
    inner = re.sub(r"<!--.*?-->", "", f.read_text(), flags=re.S)
    inner = re.search(r"<svg[^>]*>(.*)</svg>", inner, re.S).group(1)
    # Only plain shapes with plain values get in, since the page draws these as they are.
    if re.sub(r"\s+", "", shape.sub("", inner)): sys.exit(f"{f.name} holds more than shapes")
    lines.append("\t".join([f.stem, ", ".join(t.replace("\t", " ") for t in tags.get(f.stem, [])), "".join(m.group(0) for m in shape.finditer(inner))]))
out.write_text("\n".join(lines) + "\n")
print(len(lines), "icons")
P
cp "$at/x/package/LICENSE" web/icons.LICENSE
