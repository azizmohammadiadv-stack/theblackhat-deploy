#!/bin/sh
# Trusted host-side poller. No inbound endpoint, host token, SSH key, or GitHub secret.
set -eu
umask 077
PATH=/usr/local/cpanel/3rdparty/bin:/usr/local/bin:/usr/bin:/bin;export PATH
GIT_TERMINAL_PROMPT=0;GIT_CONFIG_NOSYSTEM=1;GIT_CONFIG_GLOBAL=/dev/null
export GIT_TERMINAL_PROMPT GIT_CONFIG_NOSYSTEM GIT_CONFIG_GLOBAL
AGENT=$(CDPATH= cd -P "$(dirname "$0")" && pwd -P)
[ "$AGENT" = /home/azizmohammadii/blackhat-automation ] || { printf 'INSTALL_PATH_REFUSED\n';exit 2; }
[ "$(stat -c '%a' "$AGENT")" = 700 ] && [ ! -L "$AGENT" ] || { printf 'PRIVATE_AGENT_MODE_REFUSED\n';exit 2; }
TARGET=/home/azizmohammadii/public_html/theblackhat.ir
STATE=$AGENT/state
REPO=https://github.com/azizmohammadiadv-stack/theblackhat-deploy.git
BASE=https://theblackhat.ir
for TOOL in git curl tar sha256sum stat mktemp cp mv mkdir rmdir awk date cmp;do command -v "$TOOL" >/dev/null 2>&1 || { printf 'PREFLIGHT_MISSING_TOOL %s\n' "$TOOL";exit 1; };done
for DIR in "$STATE" "$STATE/logs" "$STATE/releases";do [ ! -L "$DIR" ] || exit 2;if [ ! -d "$DIR" ];then mkdir -m 0700 "$DIR";fi;[ "$(stat -c '%a' "$DIR")" = 700 ] || { printf 'PRIVATE_DIRECTORY_MODE_REFUSED\n';exit 2; };done
log(){ printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" | tee -a "$STATE/logs/agent.log"; }
[ -d "$TARGET" ] && [ ! -L "$TARGET" ] && [ "$(CDPATH= cd -P "$TARGET" && pwd -P)" = "$TARGET" ] || exit 2
case "$(stat -c '%a' "$TARGET")" in 750|755) :;; *) exit 2;; esac
ACTION=${1:-status}
if [ "$ACTION" = status ];then
 if [ -f "$STATE/current.sha" ];then cat "$STATE/current.sha";else printf 'NO_AUTOMATED_RELEASE_YET\n';fi
 [ ! -f "$STATE/failed.sha" ] || { printf 'FAILED_SHA ';cat "$STATE/failed.sha"; };exit 0
fi
if [ "$ACTION" = preflight ];then
 [ -f "$TARGET/index.html" ] && [ -f "$TARGET/en/index.html" ] || exit 1
 git -c credential.helper= ls-remote "$REPO" refs/heads/main > "$STATE/remote-main.txt"
 curl --silent --show-error --fail --proto '=https' --connect-timeout 8 --max-time 25 --output "$STATE/preflight-http.html" "$BASE/"
 log 'HOST_PREFLIGHT_PASS git=1 curl_tls=1 target_mode_preserved=1 target_writes=0'
 printf 'PASS\n' > "$STATE/PREFLIGHT_PASS";exit 0
fi
case "$ACTION" in poll|deploy-checkout|rollback) :;; *) exit 2;; esac
if [ "$ACTION" != rollback ] && [ ! -f "$AGENT/ENABLED" ];then log 'DISARMED target_writes=0';exit 0;fi
[ -f "$STATE/PREFLIGHT_PASS" ] || { log 'HOST_PREFLIGHT_REQUIRED';exit 1; }
LOCK=$STATE/poll.lock
if ! mkdir -m 0700 "$LOCK" 2>/dev/null;then
 [ -f "$LOCK/pid" ] || exit 1;PID=$(cat "$LOCK/pid");case "$PID" in ''|*[!0-9]*) exit 2;; esac
 if kill -0 "$PID" 2>/dev/null;then exit 0;fi
 rm -f "$LOCK/pid";rmdir "$LOCK";mkdir -m 0700 "$LOCK"
fi
printf '%s\n' "$$" > "$LOCK/pid"
trap 'rm -f "$LOCK/pid";rmdir "$LOCK"' 0
trap 'exit 130' HUP INT TERM
valid_sha(){ [ "${#1}" -eq 40 ] && case "$1" in *[!0-9a-f]*) false;; *) true;; esac; }
if [ -f "$STATE/pending.sha" ];then
 SHA=$(cat "$STATE/pending.sha");valid_sha "$SHA" || exit 2
 log "RECOVERING_INTERRUPTED sha=$SHA"
 /bin/sh "$AGENT/transaction.sh" rollback "$AGENT/releases/$SHA" "$SHA" "$TARGET" "$STATE" "$BASE" >> "$STATE/logs/agent.log" 2>&1 || { log 'RECOVERY_BLOCKED';exit 1; }
 printf '%s\n' "$SHA" > "$STATE/failed.sha"
fi
if [ "$ACTION" = rollback ];then
 SHA=${2:-};valid_sha "$SHA" || exit 2
 /bin/sh "$AGENT/transaction.sh" rollback "$AGENT/releases/$SHA" "$SHA" "$TARGET" "$STATE" "$BASE" >> "$STATE/logs/agent.log" 2>&1
 log "MANUAL_ROLLBACK_PASS sha=$SHA";exit 0
fi
REMOTE=$(git -c credential.helper= ls-remote "$REPO" refs/heads/main);SHA=${REMOTE%%[[:space:]]*};valid_sha "$SHA" || exit 2
if [ "$ACTION" = deploy-checkout ];then
 [ "${2:-}" = --apply ] && [ "${3:-}" = /home/azizmohammadii/repositories/theblackhat-deploy ] || exit 2
 CHECKOUT=$3
 [ "$(git -C "$CHECKOUT" remote get-url origin)" = "$REPO" ] && [ "$(git -C "$CHECKOUT" branch --show-current)" = main ] && [ "$(git -C "$CHECKOUT" rev-parse HEAD)" = "$SHA" ] || { log 'CHECKOUT_NOT_APPROVED_MAIN';exit 1; }
fi
if [ -f "$STATE/current.sha" ] && [ "$(cat "$STATE/current.sha")" = "$SHA" ];then exit 0;fi
if [ -f "$STATE/failed.sha" ] && [ "$(cat "$STATE/failed.sha")" = "$SHA" ];then log "FAILED_RELEASE_RETRY_BLOCKED sha=$SHA";exit 0;fi
# A marker is created only after the main-branch CI validation job succeeds.
READY=$(git -c credential.helper= ls-remote "$REPO" "refs/tags/blackhat-ci-$SHA")
[ -n "$READY" ] && [ "${READY%%[[:space:]]*}" = "$SHA" ] || { log "WAITING_FOR_MAIN_CI sha=$SHA";exit 0; }
CACHE=$STATE/cache.git
[ ! -L "$CACHE" ] || exit 2
if [ ! -d "$CACHE" ];then git init --bare "$CACHE" >/dev/null;fi
git --git-dir="$CACHE" -c credential.helper= fetch --no-tags "$REPO" refs/heads/main >> "$STATE/logs/agent.log" 2>&1
[ "$(git --git-dir="$CACHE" rev-parse FETCH_HEAD)" = "$SHA" ] || { log 'MAIN_MOVED_DURING_FETCH';exit 0; }
RELEASE=$AGENT/releases/$SHA
if [ ! -d "$AGENT/releases" ];then mkdir -m 0700 "$AGENT/releases";fi
[ ! -L "$RELEASE" ] || exit 2
if [ ! -d "$RELEASE" ];then
 ARCHIVE=$STATE/candidate-$SHA.tar
 git --git-dir="$CACHE" archive --format=tar --output="$ARCHIVE" "$SHA" -- public release-files.sha256 host-required-assets.sha256
 tar -tvf "$ARCHIVE" | while IFS= read -r LINE;do case "$LINE" in -*|d*) :;; *) printf 'ARCHIVE_LINK_REFUSED\n';exit 1;; esac;done
 tar -tf "$ARCHIVE" | while IFS= read -r REL;do case "$REL" in public/|public/*|release-files.sha256|host-required-assets.sha256) :;; *) exit 1;; esac;case "$REL" in /*|*..*|*[!A-Za-z0-9_./-]*) exit 1;; esac;done
 mkdir -m 0700 "$RELEASE";tar -xf "$ARCHIVE" -C "$RELEASE";rm -f "$ARCHIVE"
fi
# Recheck main immediately before the transaction. Only approved main is deployable.
LATEST=$(git -c credential.helper= ls-remote "$REPO" refs/heads/main);[ "${LATEST%%[[:space:]]*}" = "$SHA" ] || exit 0
log "DEPLOY_ATTEMPT sha=$SHA"
if /bin/sh "$AGENT/transaction.sh" apply "$RELEASE" "$SHA" "$TARGET" "$STATE" "$BASE" >> "$STATE/logs/agent.log" 2>&1;then
 log "PUBLICATION_VERIFIED sha=$SHA domain=theblackhat.ir"
else
 printf '%s\n' "$SHA" > "$STATE/failed.sha";log "DEPLOY_FAILED_OR_ROLLED_BACK sha=$SHA";exit 1
fi
