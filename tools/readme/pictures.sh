#!/bin/sh
# Remakes the README's pictures in images/: prints the files in tools/readme
# and two of the extension's own (a stretch of src/diff.ts, a change to
# src/open.ts) in a VS Code window of its own, then turns the first page of
# each printout into a PNG, A4 with 1 cm margins, through Edge.
# Needs `code` on the PATH, Playwright for Python with Edge, and pdftoppm.
# Usage: tools/readme/pictures.sh [python with playwright]
set -e
repo=$(cd "$(dirname "$0")/../.." && pwd)
python=${1:-python3}
# Under /tmp: the macOS temp folder makes a path too long for the socket of
# a VS Code with a --user-data-dir there, which then never starts.
work=$(mktemp -d /tmp/basicprint-pictures.XXXX)
tmp=$(node -e 'console.log(require("os").tmpdir())')

mkdir -p "$work/ws/src" "$work/user/User" "$work/out"
cp "$repo/tools/readme/order-pipeline.md" "$repo/tools/readme/orders.csv" "$work/ws/"
cp "$repo/src/diff.ts" "$work/ws/src/"
# A change under Git, or the two sides would be two files, both named at the foot.
git -C "$repo" show 9b09f7e^:src/open.ts > "$work/ws/src/open.ts"
git -C "$work/ws" init -q
git -C "$work/ws" add src/open.ts
git -C "$work/ws" -c user.name=pictures -c user.email=pictures@example.invalid commit -qm start
git -C "$repo" show 9b09f7e:src/open.ts > "$work/ws/src/open.ts"
# A browser that does not exist: the printout is written, and nothing opens.
cat > "$work/user/User/settings.json" <<'JSON'
{
  "basicprint.browserPath": "No Such Browser",
  "basicprint.footer": "full",
  "workbench.startupEditor": "none",
  "security.workspace.trust.enabled": false
}
JSON

(cd "$repo" && npm run compile >/dev/null)
touch "$work/start"
code --user-data-dir "$work/user" --extensions-dir "$work/extensions" \
	--disable-extensions --extensionDevelopmentPath="$repo" \
	--extensionTestsPath="$repo/tools/readme/print.js" "$work/ws" --wait >/dev/null 2>&1

for f in $(find "$tmp" -maxdepth 1 -name 'basicprint-*.html' -newer "$work/start"); do
	name=$(basename "$f" | sed -E 's/^basicprint-(.*)-[0-9]+\.html$/\1/')
	cp "$f" "$work/out/$name.html"
done
"$python" "$repo/tools/readme/pictures.py" "$work/out" "$repo/images"
rm -rf "$work"
