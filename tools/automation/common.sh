#!/bin/sh
# POSIX shell helpers. No Python, Node, credentials, or network access.
set -eu
LC_ALL=C
export LC_ALL
umask 022
fail() { printf 'BLOCKED: %s\n' "$*" >&2; exit 1; }
require_tools() {
 for RT_TOOL in sha256sum cp mkdir chmod stat mv mktemp find dirname sort cmp rm; do
  command -v "$RT_TOOL" >/dev/null 2>&1 || fail "Required standard host tool unavailable: $RT_TOOL"
 done
}
safe_relative() {
 case "$1" in ''|/*|.*|*/.*|*..*|*//*|*[!A-Za-z0-9_./-]*) fail "Unsafe path: $1";; esac
}
safe_web() {
 safe_relative "$1"
 case "$1" in
  en/*.html|assets/static/*.css|assets/static/*.js|robots.txt|sitemap.xml) ;;
  */*) fail "Non-web path refused: $1";;
  *.html) ;;
  *) fail "Protected or non-web file refused: $1";;
 esac
}
safe_asset() {
 safe_relative "$1"
 case "$1" in assets/fonts/dana-local/dana-400.ttf|assets/fonts/dana-local/dana-500.ttf|assets/fonts/dana-local/dana-600.ttf|assets/fonts/dana-local/dana-700.ttf|assets/fonts/dana-local/dana-800.ttf) ;;
  assets/media/*.png|assets/media/*.webp|assets/media/*.jpg|assets/media/*.jpeg|assets/media/*.svg) ;;
  *) fail "Invalid host-only dependency: $1";;
 esac
}
valid_digest() {
 [ "${#1}" -eq 64 ] || fail 'Invalid SHA-256 digest length'
 case "$1" in *[!0-9a-f]*) fail 'Invalid SHA-256 digest';; esac
}
no_symlinks() {
 NS_CURRENT=$1; NS_REST=$2
 [ ! -L "$NS_CURRENT" ] || fail "Symlink refused: $NS_CURRENT"
 while :; do
  NS_PART=${NS_REST%%/*}; NS_CURRENT=$NS_CURRENT/$NS_PART
  [ ! -L "$NS_CURRENT" ] || fail "Symlink refused: $NS_CURRENT"
  [ "$NS_REST" != "$NS_PART" ] || break
  NS_REST=${NS_REST#*/}
 done
}
load_manifests() {
 WEB_MANIFEST=$ROOT/release-files.sha256
 HOST_MANIFEST=$ROOT/host-required-assets.sha256
 [ -f "$WEB_MANIFEST" ] && [ -r "$WEB_MANIFEST" ] || fail 'Release checksum manifest unavailable'
 [ -f "$HOST_MANIFEST" ] && [ -r "$HOST_MANIFEST" ] || fail 'Host dependency manifest unavailable'
 WEB_NAMES='|'; WEB_COUNT=0
 while read -r LM_HASH LM_REL LM_EXTRA || [ -n "${LM_HASH}${LM_REL}${LM_EXTRA}" ]; do
  [ -z "$LM_EXTRA" ] || fail 'Unexpected release manifest columns'
  valid_digest "$LM_HASH"; safe_web "$LM_REL"
  case "$WEB_NAMES" in *"|$LM_REL|"*) fail "Duplicate release path: $LM_REL";; esac
  WEB_NAMES=$WEB_NAMES$LM_REL'|'; WEB_COUNT=$((WEB_COUNT + 1))
 done < "$WEB_MANIFEST"
 case "$WEB_COUNT" in 195|196) :;; *) fail 'Unapproved release file count';; esac
 HOST_NAMES='|'; HOST_COUNT=0; FONT_COUNT=0
 while read -r LM_HASH LM_REL LM_EXTRA || [ -n "${LM_HASH}${LM_REL}${LM_EXTRA}" ]; do
  [ -z "$LM_EXTRA" ] || fail 'Unexpected host manifest columns'
  valid_digest "$LM_HASH"; safe_asset "$LM_REL"
  case "$LM_REL" in assets/fonts/dana-local/*) FONT_COUNT=$((FONT_COUNT + 1));; esac
  case "$HOST_NAMES" in *"|$LM_REL|"*) fail "Duplicate dependency path: $LM_REL";; esac
  HOST_NAMES=$HOST_NAMES$LM_REL'|'; HOST_COUNT=$((HOST_COUNT + 1))
 done < "$HOST_MANIFEST"
 case "$WEB_COUNT:$HOST_COUNT:$FONT_COUNT" in 195:111:0|196:116:5) :;; *) fail 'Unapproved payload/dependency/font contract';; esac
}
validate_web_tree() {
 VW_ROOT=$1
 [ -d "$VW_ROOT" ] && [ ! -L "$VW_ROOT" ] || fail "Invalid web tree: $VW_ROOT"
 while read -r VW_HASH VW_REL VW_EXTRA || [ -n "${VW_HASH}${VW_REL}${VW_EXTRA}" ]; do
  no_symlinks "$VW_ROOT" "$VW_REL"
  [ -f "$VW_ROOT/$VW_REL" ] && [ -r "$VW_ROOT/$VW_REL" ] || fail "Web file missing/unreadable: $VW_REL"
 done < "$WEB_MANIFEST"
 find "$VW_ROOT" -type l -print | while IFS= read -r VW_LINK; do fail "Symlink in web tree: $VW_LINK"; done
 find "$VW_ROOT" -type f -print | while IFS= read -r VW_FILE; do
  VW_REL=${VW_FILE#"$VW_ROOT/"}; safe_web "$VW_REL"
  case "$WEB_NAMES" in *"|$VW_REL|"*) :;; *) fail "Unknown web file; no automatic removal: $VW_REL";; esac
 done
 (cd "$VW_ROOT" && sha256sum --strict --quiet -c "$WEB_MANIFEST") || fail 'Web tree checksum verification failed'
}
host_images_readable() {
 # Repeated before every destination mutation, not just once at startup.
 HR_COUNT=0
 while read -r HR_HASH HR_REL HR_EXTRA || [ -n "${HR_HASH}${HR_REL}${HR_EXTRA}" ]; do
  no_symlinks "$TARGET" "$HR_REL"
  [ -f "$TARGET/$HR_REL" ] && [ -r "$TARGET/$HR_REL" ] || fail "Required host image missing or unreadable: $HR_REL"
  HR_COUNT=$((HR_COUNT + 1))
 done < "$HOST_MANIFEST"
 [ "$HR_COUNT" -eq "$HOST_COUNT" ] || fail 'Host dependency count differs from validated contract'
}
host_images_verified() {
 host_images_readable
 (cd "$TARGET" && sha256sum --strict --quiet -c "$HOST_MANIFEST") || fail 'A host image is unreadable or has an unapproved checksum'
}
