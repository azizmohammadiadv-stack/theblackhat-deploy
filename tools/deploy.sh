#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -P "$(dirname "$0")/.." && pwd -P)
. "$ROOT/tools/common.sh"
require_tools
load_manifests
PRODUCTION_TARGET=/home/azizmohammadii/public_html/theblackhat.ir
REQUESTED_TARGET=$PRODUCTION_TARGET
APPLY=false; SANDBOX=false; TEMP_FILE=''
while [ "$#" -gt 0 ]; do
 case "$1" in
  --apply) APPLY=true; shift;;
  --sandbox) SANDBOX=true; shift;;
  --target) [ "$#" -ge 2 ] || fail 'Missing target argument'; REQUESTED_TARGET=$2; shift 2;;
  *) fail "Unknown argument: $1";;
 esac
done
case "$REQUESTED_TARGET" in /*) :;; *) fail 'Target must be absolute';; esac
[ -d "$REQUESTED_TARGET" ] && [ -r "$REQUESTED_TARGET" ] && [ -x "$REQUESTED_TARGET" ] || fail 'Existing readable/executable document root required'
CHECK_PARENT=${REQUESTED_TARGET%/}
while [ -n "$CHECK_PARENT" ] && [ "$CHECK_PARENT" != / ]; do
 [ ! -L "$CHECK_PARENT" ] || fail "Symlink target ancestor refused: $CHECK_PARENT"
 CHECK_PARENT=$(dirname "$CHECK_PARENT")
done
TARGET=$(CDPATH= cd -P "$REQUESTED_TARGET" && pwd -P)
case "$TARGET/" in "$ROOT/"*|/) fail 'Target must be outside the release checkout';; esac
case "$ROOT/" in "$TARGET/"*) fail 'Target cannot be an ancestor of the release checkout';; esac
if [ "$SANDBOX" = true ]; then
 [ "$TARGET" != "$PRODUCTION_TARGET" ] || fail 'Sandbox cannot target production'
 [ -f "$TARGET/.blackhat-deploy-sandbox" ] && [ -r "$TARGET/.blackhat-deploy-sandbox" ] || fail 'Explicit sandbox marker required'
else
 [ "$TARGET" = "$PRODUCTION_TARGET" ] || fail 'Unapproved production target'
fi
case "$(stat -c '%a' "$TARGET")" in
 750|755) :;;
 *) fail 'Document root must already be 0750 or 0755; its permissions will not be changed';;
esac
# Complete global preflight precedes any writes, even build-output creation.
host_images_verified
validate_web_tree "$ROOT/public"
validate_web_tree "$ROOT/build"
[ -w "$TARGET" ] || fail 'Target is not writable'
CHECKED_DIRS='|'
while read -r P_HASH P_REL P_EXTRA || [ -n "${P_HASH}${P_REL}${P_EXTRA}" ]; do
 no_symlinks "$TARGET" "$P_REL"
 P_DEST=$TARGET/$P_REL
 if [ -e "$P_DEST" ]; then
  [ -f "$P_DEST" ] && [ -r "$P_DEST" ] || fail "Destination is not a readable regular file: $P_REL"
 fi
 P_PARENT=$(dirname "$P_DEST")
 while [ "$P_PARENT" != "$TARGET" ]; do
  if [ -e "$P_PARENT" ]; then
   [ -d "$P_PARENT" ] && [ -w "$P_PARENT" ] && [ -x "$P_PARENT" ] || fail "Destination directory unavailable: $P_PARENT"
   case "$CHECKED_DIRS" in *"|$P_PARENT|"*) :;; *)
    case "$(stat -c '%a' "$P_PARENT")" in
     750|755) :;;
     *) fail "Existing destination directory must be 0750 or 0755: $P_PARENT";;
    esac
    CHECKED_DIRS=$CHECKED_DIRS$P_PARENT'|';;
   esac
  fi
  P_PARENT=$(dirname "$P_PARENT")
 done
done < "$WEB_MANIFEST"
printf 'PREFLIGHT_PASS required_images=103 existence=PASS readability=PASS checksums=PASS\n'
ADD=0; REPLACE=0; UNCHANGED=0
cleanup_temp() { if [ -n "$TEMP_FILE" ] && [ -f "$TEMP_FILE" ]; then rm -f "$TEMP_FILE"; fi; }
trap cleanup_temp 0
trap 'exit 1' HUP INT TERM
# Walk one component at a time: never chmod an existing host directory.
ensure_destination_parent() {
 ED_CURRENT=$TARGET
 case "$1" in */*) ED_REST=${1%/*};; *) return 0;; esac
 while :; do
  ED_PART=${ED_REST%%/*}; ED_CURRENT=$ED_CURRENT/$ED_PART
  [ ! -L "$ED_CURRENT" ] || fail "Destination directory symlink refused: $ED_CURRENT"
  if [ -e "$ED_CURRENT" ]; then
   [ -d "$ED_CURRENT" ] && [ -w "$ED_CURRENT" ] && [ -x "$ED_CURRENT" ] || fail "Destination directory unavailable: $ED_CURRENT"
   case "$(stat -c '%a' "$ED_CURRENT")" in
    750|755) :;;
    *) fail "Existing destination directory must be 0750 or 0755: $ED_CURRENT";;
   esac
  else
   mkdir -m 0755 "$ED_CURRENT"
  fi
  [ "$ED_REST" != "$ED_PART" ] || break
  ED_REST=${ED_REST#*/}
 done
}
while read -r SEND_HASH SEND_REL SEND_EXTRA || [ -n "${SEND_HASH}${SEND_REL}${SEND_EXTRA}" ]; do
 DEST=$TARGET/$SEND_REL
 if [ ! -e "$DEST" ]; then ACTION=ADD; ADD=$((ADD + 1))
 elif cmp -s "$ROOT/build/$SEND_REL" "$DEST"; then ACTION=UNCHANGED; UNCHANGED=$((UNCHANGED + 1))
 else ACTION=REPLACE; REPLACE=$((REPLACE + 1)); fi
 printf '%s\t%s\n' "$ACTION" "$SEND_REL"
 if [ "$APPLY" = true ]; then
  # Every file (including permission-only normalization) gets a fresh 103-image gate.
  host_images_readable
  no_symlinks "$TARGET" "$SEND_REL"
  DEST_PARENT=$(dirname "$DEST")
  if [ "$ACTION" != UNCHANGED ]; then
   ensure_destination_parent "$SEND_REL"
   TEMP_FILE=$(mktemp "$DEST_PARENT/.blackhat-upload.XXXXXXXX")
   cp "$ROOT/build/$SEND_REL" "$TEMP_FILE"
   chmod 0644 "$TEMP_FILE"
   TEMP_SHA=$(sha256sum "$TEMP_FILE"); TEMP_SHA=${TEMP_SHA%% *}
   [ "$TEMP_SHA" = "$SEND_HASH" ] || fail "Temporary checksum mismatch: $SEND_REL"
   # Recheck again immediately before atomic replacement.
   host_images_readable
   no_symlinks "$TARGET" "$SEND_REL"
   mv -f "$TEMP_FILE" "$DEST"
   TEMP_FILE=''
  else
   chmod 0644 "$DEST"
  fi
 fi
done < "$WEB_MANIFEST"
if [ "$APPLY" = true ]; then
 (cd "$TARGET" && sha256sum --strict --quiet -c "$WEB_MANIFEST") || fail 'Post-transfer checksums failed'
 host_images_verified
 printf 'APPLY_PASS files=195 deleted_existing=0\n'
else printf 'DRY_RUN_PASS target_writes=0\n'; fi
printf 'SUMMARY add=%s replace=%s unchanged=%s\n' "$ADD" "$REPLACE" "$UNCHANGED"
