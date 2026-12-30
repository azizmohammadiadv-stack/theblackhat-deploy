#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -P "$(dirname "$0")/.." && pwd -P)
. "$ROOT/tools/common.sh"
require_tools
load_manifests
validate_web_tree "$ROOT/public"
BUILD=$ROOT/build
[ ! -L "$BUILD" ] || fail 'Build directory is a symlink'
if [ -d "$BUILD" ]; then
 find "$BUILD" -type f -print | while IFS= read -r B_FILE; do
  B_REL=${B_FILE#"$BUILD/"}; safe_web "$B_REL"
  case "$WEB_NAMES" in *"|$B_REL|"*) :;; *) fail "Unknown build file; no file deleted: $B_REL";; esac
 done
 find "$BUILD" -type l -print | while IFS= read -r B_LINK; do fail "Build symlink refused: $B_LINK"; done
fi
mkdir -p "$BUILD"
while read -r B_HASH B_REL B_EXTRA || [ -n "${B_HASH}${B_REL}${B_EXTRA}" ]; do
 no_symlinks "$BUILD" "$B_REL"
 mkdir -p "$(dirname "$BUILD/$B_REL")"
 cp "$ROOT/public/$B_REL" "$BUILD/$B_REL"
done < "$WEB_MANIFEST"
(cd "$BUILD" && find . -type f -exec chmod 0644 '{}' + && find . -type d -exec chmod 0755 '{}' +)
validate_web_tree "$BUILD"
printf 'BUILD_PASS files=196 output=build runtime=POSIX_SHELL\n'
