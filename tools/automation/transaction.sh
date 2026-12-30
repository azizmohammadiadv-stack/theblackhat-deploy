#!/bin/sh
# Installed outside public_html. Never executes code from a candidate checkout.
set -eu
umask 077
AGENT=$(CDPATH= cd -P "$(dirname "$0")" && pwd -P)
MODE=production
if [ "${1:-}" = --sandbox ]; then MODE=sandbox;shift;fi
ACTION=$1; ROOT=$2; SHA=$3; TARGET=$4; STATE=$5; BASE=$6
case "$SHA" in *[!0-9a-f]*|'') exit 2;; esac
[ "${#SHA}" -eq 40 ] || exit 2
if [ "$MODE" = production ];then
 PATH=/usr/local/cpanel/3rdparty/bin:/usr/local/bin:/usr/bin:/bin;export PATH
 [ "$AGENT" = /home/azizmohammadii/blackhat-automation ] && [ "$TARGET" = /home/azizmohammadii/public_html/theblackhat.ir ] && [ "$STATE" = "$AGENT/state" ] && [ "$ROOT" = "$AGENT/releases/$SHA" ] && [ "$BASE" = https://theblackhat.ir ] || exit 2
 [ -z "${BLACKHAT_TEST_FAIL_AFTER:-}${BLACKHAT_TEST_PAUSE_AFTER:-}" ] || exit 2
else
 [ "$TARGET" != /home/azizmohammadii/public_html/theblackhat.ir ] || exit 2
 case "$STATE" in /tmp/blackhat-09h-*/*) :;; *) exit 2;; esac
 [ -f "$STATE/.blackhat-sandbox" ] || exit 2
fi
. "$AGENT/common.sh"
umask 077
require_tools
for TOOL in curl date awk wc rmdir df du;do command -v "$TOOL" >/dev/null 2>&1 || fail "Missing tool: $TOOL";done
load_manifests
for P in "$TARGET" "$ROOT" "$STATE";do [ -d "$P" ] && [ ! -L "$P" ] && [ "$(CDPATH= cd -P "$P" && pwd -P)" = "$P" ] || fail 'Unsafe root';done
no_symlinks / "${TARGET#/}"
case "$(stat -c '%a' "$TARGET")" in 750|755) :;; *) fail 'Target mode must be 0750 or 0755';; esac
case "$(stat -c '%a' "$STATE")" in 700) :;; *) fail 'Private state must be 0700';; esac
LOCK=$STATE/deploy.lock; BACKUP=$STATE/backups/$SHA; APPLYING=false; KEEP_LOCK=false
restore_preflight() {
 [ -f "$BACKUP/COMPLETE" ] && [ ! -L "$BACKUP" ] || return 1
 (cd "$BACKUP/files" && sha256sum --strict --quiet -c "$BACKUP/files.sha256") || return 1
 while read -r REL;do
  safe_web "$REL";no_symlinks "$TARGET" "$REL"
  if [ -e "$TARGET/$REL" ];then
   [ -f "$TARGET/$REL" ] || return 1
   NOW=$(sha256sum "$TARGET/$REL");NOW=${NOW%% *}
   NEW=$(awk -v p="$REL" '$2==p{print $1}' "$WEB_MANIFEST")
   OLD=$(awk -v p="$REL" '$2==p{print $1}' "$BACKUP/files.sha256")
   [ "$NOW" = "$NEW" ] || [ "$NOW" = "$OLD" ] || return 1
  fi
 done < "$BACKUP/touched"
}
restore() {
 restore_preflight || { printf 'ROLLBACK_BLOCKED concurrent change or invalid backup\n';return 1; }
 while read -r REL;do
  if [ -f "$BACKUP/files/$REL" ];then
   PARENT=$(dirname "$TARGET/$REL");TEMP=$(mktemp "$PARENT/.blackhat-rollback.XXXXXXXX")
   cp "$BACKUP/files/$REL" "$TEMP";ORIGINAL_MODE=$(awk -v p="$REL" '$2==p{print $1}' "$BACKUP/modes")
   chmod "$ORIGINAL_MODE" "$TEMP";mv -f "$TEMP" "$TARGET/$REL"
  elif [ -f "$TARGET/$REL" ];then
   # Only a file proven absent before this attempt and still matching our bytes.
   grep -F -x "$REL" "$BACKUP/absent" >/dev/null || return 1
   rm -f "$TARGET/$REL"
  fi
 done < "$BACKUP/touched"
 (cd "$TARGET" && sha256sum --strict --quiet -c "$BACKUP/files.sha256") || return 1
 if [ -s "$BACKUP/protected.sha256" ];then (cd "$TARGET" && sha256sum --strict --quiet -c "$BACKUP/protected.sha256") || return 1;fi
 if [ ! -s "$BACKUP/absent" ];then /bin/sh "$AGENT/health.sh" "$BACKUP/files.sha256" "$BASE" "$STATE/health-rollback" "$SHA" "$MODE" || return 1;fi
 if [ -f "$BACKUP/previous.sha" ];then cp "$BACKUP/previous.sha" "$STATE/current.sha";else rm -f "$STATE/current.sha";fi
 printf 'ROLLBACK_PASS restored_previous_bytes=1 protected_settings_untouched=1\n'
}
finish() {
 CODE=$?;trap - 0 HUP INT TERM
 if [ "$APPLYING" = true ];then
  if restore;then printf '%s\n' "$SHA" > "$STATE/failed.sha";rm -f "$STATE/pending.sha";else KEEP_LOCK=true;printf 'MANUAL_RECOVERY_REQUIRED\n';fi
 fi
 if [ "$KEEP_LOCK" = false ];then rm -f "$LOCK/pid";rmdir "$LOCK";fi
 exit "$CODE"
}
if ! mkdir -m 0700 "$LOCK" 2>/dev/null;then
 [ -f "$LOCK/pid" ] || fail 'Unidentified deploy lock'
 OWNER=$(cat "$LOCK/pid");case "$OWNER" in ''|*[!0-9]*) fail 'Invalid lock owner';; esac
 if kill -0 "$OWNER" 2>/dev/null;then fail 'Another deployment is running';fi
 # A killed transaction is recovered before another release can mutate the site.
 [ -f "$STATE/pending.sha" ] || fail 'Stale lock requires explicit inspection'
 PENDING=$(cat "$STATE/pending.sha");[ "$PENDING" = "$SHA" ] || fail 'Recover the interrupted SHA before proceeding'
 rm -f "$LOCK/pid";rmdir "$LOCK";mkdir -m 0700 "$LOCK"
fi
printf '%s\n' "$$" > "$LOCK/pid"
trap finish 0;trap 'exit 130' HUP INT TERM
if [ "$ACTION" = rollback ];then restore;rm -f "$STATE/pending.sha";exit 0;fi
[ "$ACTION" = apply ] || fail 'Invalid transaction action'
if [ -f "$STATE/pending.sha" ];then
 [ "$(cat "$STATE/pending.sha")" = "$SHA" ] || fail 'Interrupted release requires recovery'
 restore;rm -f "$STATE/pending.sha";printf '%s\n' "$SHA" > "$STATE/failed.sha";fail 'Interrupted release recovered; automatic retry blocked'
fi
validate_web_tree "$ROOT/public";host_images_verified
# Keep enough private space for a complete payload backup plus working files.
AVAILABLE=$(df -Pk "$STATE" | awk 'END{print $4}')
NEEDED=$(du -sk "$ROOT/public" | awk '{print $1}')
case "$AVAILABLE:$NEEDED" in *[!0-9:]*|'') fail 'Disk-space check unavailable';; esac
[ "$AVAILABLE" -gt "$((NEEDED * 3 + 10240))" ] || fail 'Insufficient private backup disk space'
[ ! -e "$BACKUP" ] || fail 'Backup already exists; refusing automatic retry'
mkdir -p "$STATE/backups";mkdir -m 0700 "$BACKUP";mkdir -m 0700 "$BACKUP/files" "$BACKUP/protected"
: > "$BACKUP/files.sha256";: > "$BACKUP/modes";: > "$BACKUP/absent";: > "$BACKUP/touched"
if [ -f "$STATE/current.sha" ];then cp "$STATE/current.sha" "$BACKUP/previous.sha";fi
while read -r HASH REL EXTRA;do
 no_symlinks "$TARGET" "$REL"
 PARENT=$(dirname "$TARGET/$REL")
 while [ "$PARENT" != "$TARGET" ];do
  if [ -d "$PARENT" ];then case "$(stat -c '%a' "$PARENT")" in 750|755) :;; *) fail 'Existing directory mode refused';; esac;fi
  PARENT=$(dirname "$PARENT")
 done
 if [ -e "$TARGET/$REL" ];then
  [ -f "$TARGET/$REL" ] && [ -r "$TARGET/$REL" ] || fail 'Unreadable destination file'
  mkdir -p "$(dirname "$BACKUP/files/$REL")";cp "$TARGET/$REL" "$BACKUP/files/$REL"
  OLD=$(sha256sum "$BACKUP/files/$REL");OLD=${OLD%% *};printf '%s  %s\n' "$OLD" "$REL" >> "$BACKUP/files.sha256"
  stat -c '%a' "$TARGET/$REL" | awk -v p="$REL" '{print $0" "p}' >> "$BACKUP/modes"
 else printf '%s\n' "$REL" >> "$BACKUP/absent";fi
done < "$WEB_MANIFEST"
: > "$BACKUP/protected.sha256"
for REL in .htaccess en/.htaccess php.ini .user.ini en/php.ini en/.user.ini;do
 no_symlinks "$TARGET" "$REL"
 if [ -f "$TARGET/$REL" ];then mkdir -p "$(dirname "$BACKUP/protected/$REL")";cp "$TARGET/$REL" "$BACKUP/protected/$REL";chmod 0600 "$BACKUP/protected/$REL";P=$(sha256sum "$TARGET/$REL");P=${P%% *};printf '%s  %s\n' "$P" "$REL" >> "$BACKUP/protected.sha256";fi
done
(cd "$BACKUP/files" && sha256sum --strict --quiet -c "$BACKUP/files.sha256") || fail 'Backup checksum failed'
printf 'COMPLETE\n' > "$BACKUP/COMPLETE"
# The old live site must be healthy before any publication write.
if [ ! -s "$BACKUP/absent" ];then /bin/sh "$AGENT/health.sh" "$BACKUP/files.sha256" "$BASE" "$STATE/health-before" "$SHA" "$MODE";fi
host_images_verified
printf '%s\n' "$SHA" > "$STATE/pending.sha";APPLYING=true;WRITES=0
while read -r HASH REL EXTRA;do
 if [ -f "$TARGET/$REL" ] && cmp -s "$ROOT/public/$REL" "$TARGET/$REL" && [ "$(stat -c '%a' "$TARGET/$REL")" = 644 ];then continue;fi
 host_images_readable;no_symlinks "$TARGET" "$REL"
 printf '%s\n' "$REL" >> "$BACKUP/touched"
 PARENT=$TARGET;REST=${REL%/*}
 case "$REL" in */*)
  while :;do PART=${REST%%/*};PARENT=$PARENT/$PART;[ -d "$PARENT" ] || mkdir -m 0755 "$PARENT";[ "$REST" != "$PART" ] || break;REST=${REST#*/};done;;
 esac
 TEMP=$(mktemp "$(dirname "$TARGET/$REL")/.blackhat-upload.XXXXXXXX");cp "$ROOT/public/$REL" "$TEMP";chmod 0644 "$TEMP"
 CHECK=$(sha256sum "$TEMP");CHECK=${CHECK%% *};[ "$CHECK" = "$HASH" ] || fail 'Temporary file checksum failed'
 host_images_readable;no_symlinks "$TARGET" "$REL";mv -f "$TEMP" "$TARGET/$REL";WRITES=$((WRITES + 1))
 if [ "$MODE" = sandbox ] && [ "${BLACKHAT_TEST_FAIL_AFTER:-0}" -gt 0 ] && [ "$WRITES" -ge "$BLACKHAT_TEST_FAIL_AFTER" ];then fail 'Injected test interruption';fi
 if [ "$MODE" = sandbox ] && [ "${BLACKHAT_TEST_PAUSE_AFTER:-0}" -gt 0 ] && [ "$WRITES" -eq "$BLACKHAT_TEST_PAUSE_AFTER" ];then sleep 30;fi
done < "$WEB_MANIFEST"
(cd "$TARGET" && sha256sum --strict --quiet -c "$WEB_MANIFEST") || fail 'Published files mismatch'
if [ -s "$BACKUP/protected.sha256" ];then (cd "$TARGET" && sha256sum --strict --quiet -c "$BACKUP/protected.sha256") || fail 'Protected settings changed concurrently';fi
host_images_verified
/bin/sh "$AGENT/health.sh" "$WEB_MANIFEST" "$BASE" "$STATE/health-after" "$SHA" "$MODE"
printf '%s\n' "$SHA" > "$STATE/current.sha.new";mv -f "$STATE/current.sha.new" "$STATE/current.sha"
APPLYING=false;rm -f "$STATE/pending.sha"
printf 'DEPLOY_PASS sha=%s files=%s writes=%s deleted_existing=0\n' "$SHA" "$WEB_COUNT" "$WRITES"
