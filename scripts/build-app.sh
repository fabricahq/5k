#!/bin/sh
# Builds the command and build/5k-pr-review.app. With --install it also copies the app to /Applications and links the
# skill into ~/.claude/skills, where it takes the place of a project's own 5k-pr-review.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
home="${FIVEK_HOME:-$HOME/Library/Application Support/5k-pr-review}"
app=build/5k-pr-review.app
mkdir -p build "$home"
blood build fivek.main -o build/5k-pr-review.new
mv build/5k-pr-review.new build/5k-pr-review
swiftc -O -swift-version 5 -parse-as-library -target arm64-apple-macos15.0 -o build/window desktop/main.swift
if [ ! -f build/icon.icns ] || [ desktop/icon.swift -nt build/icon.icns ]; then
  swift desktop/icon.swift build/icon.iconset
  iconutil -c icns -o build/icon.icns build/icon.iconset
fi
rm -rf "$app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp desktop/Info.plist "$app/Contents/Info.plist"
cp build/icon.icns "$app/Contents/Resources/5k-pr-review.icns"
cp build/window "$app/Contents/MacOS/5k-pr-review"
codesign --force --sign "${FIVEK_SIGN_IDENTITY:--}" "$app"
printf '%s\n' "$PWD/sections" >"$home/library"
echo "Built $PWD/$app"
[ "${1:-}" = "--install" ] || exit 0
rm -rf /Applications/5k-pr-review.app
cp -R "$app" /Applications/
skill="$HOME/.claude/skills/5k-pr-review"
if [ -e "$skill" ] && [ ! -L "$skill" ]; then echo "$skill is already there and isn't a link, so it was left alone." >&2; exit 1; fi
mkdir -p "$HOME/.claude/skills"
ln -sfn "$PWD/skills/5k-pr-review" "$skill"
echo "Installed /Applications/5k-pr-review.app and $skill"
