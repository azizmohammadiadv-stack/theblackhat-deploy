#!/bin/sh
# Verify the actual served bytes, not just a successful command or HTTP 200.
set -eu
umask 077
MANIFEST=$1; BASE=$2; OUTPUT=$3; SHA=$4; MODE=${5:-production}
case "$SHA" in *[!0-9a-f]*|'') exit 2;; esac
[ "${#SHA}" -eq 40 ] || exit 2
if [ "$MODE" = sandbox ]; then
 case "$BASE" in http://127.0.0.1:[0-9]*) :;; *) exit 2;; esac
 PROTOCOL='=http'
else
 [ "$BASE" = https://theblackhat.ir ] || exit 2
 PROTOCOL='=https'
fi
mkdir -p "$OUTPUT"
N=0
while read -r EXPECTED REL EXTRA || [ -n "${EXPECTED}${REL}${EXTRA}" ]; do
 [ -z "$EXTRA" ] || exit 2
 case "$REL" in ''|/*|.*|*/.*|*..*|*[!A-Za-z0-9_./-]*) exit 2;; esac
 case "$REL" in index.html) URL=/;; en/index.html) URL=/en/;; *) URL=/$REL;; esac
 RESULT=$(curl --silent --show-error --proto "$PROTOCOL" --proto-redir "$PROTOCOL" --location --max-redirs 3 --connect-timeout 8 --max-time 25 --compressed --header 'Cache-Control: no-cache' --header 'Pragma: no-cache' --output "$OUTPUT/body" --write-out '%{http_code} %{url_effective}' "$BASE$URL?blackhat_release=$SHA") || exit 1
 CODE=${RESULT%% *}; EFFECTIVE=${RESULT#* }
 [ "$CODE" = 200 ] || { printf 'HEALTH_HTTP_FAIL %s %s\n' "$REL" "$CODE"; exit 1; }
 case "$EFFECTIVE" in "$BASE/"*) :;; *) printf 'HEALTH_REDIRECT_REFUSED\n'; exit 1;; esac
 GOT=$(sha256sum "$OUTPUT/body");GOT=${GOT%% *}
 [ "$GOT" = "$EXPECTED" ] || { printf 'HEALTH_HASH_FAIL %s\n' "$REL";exit 1; }
 N=$((N + 1))
done < "$MANIFEST"
case "$N" in 195|196) :;; *) exit 2;; esac
for LOCALE in '' en/; do
 CODE=$(curl --silent --show-error --proto "$PROTOCOL" --proto-redir "$PROTOCOL" --connect-timeout 8 --max-time 25 --output "$OUTPUT/body" --write-out '%{http_code}' "$BASE/${LOCALE}__blackhat_missing_$SHA") || exit 1
 [ "$CODE" = 404 ] || { printf 'HEALTH_404_FAIL %s\n' "$LOCALE";exit 1; }
done
rm -f "$OUTPUT/body"
printf 'HTTP_HEALTH_PASS files=%s domain=%s\n' "$N" "$BASE"
