#!/usr/bin/env bash
# Restore a backup made by backup.sh.
#   MONGODB_URI=mongodb://.../webtivora  deploy/restore.sh <archive.gz> --confirm
# By default the data goes back into the database named in MONGODB_URI (disaster recovery) and DROPS that database's existing
# collections first, so --confirm is mandatory. To verify a backup safely, restore it into a DIFFERENT database:
#   RESTORE_TO_DB=webtivora_restore_check MONGODB_URI=... deploy/restore.sh <archive.gz> --confirm
# If the archive was taken from another database name, set BACKUP_SOURCE_DB to that name.
set -euo pipefail
: "${MONGODB_URI:?MONGODB_URI is required}"
FILE="${1:?usage: restore.sh <archive.gz> --confirm}"
[ "${2:-}" = "--confirm" ] || { echo "Refusing to overwrite data without --confirm" >&2; exit 2; }
[ -s "$FILE" ] || { echo "no such archive: $FILE" >&2; exit 1; }
URI_DB="$(printf '%s' "$MONGODB_URI" | sed -E 's#^[^/]+//[^/]+/([^?]*).*$#\1#')"
[ -n "$URI_DB" ] && [ "$URI_DB" != "$MONGODB_URI" ] || { echo "MONGODB_URI must include the database name" >&2; exit 1; }
SRC_DB="${BACKUP_SOURCE_DB:-$URI_DB}"; TARGET_DB="${RESTORE_TO_DB:-$URI_DB}"
BASE_URI="$(printf '%s' "$MONGODB_URI" | sed -E 's#^([^/]+//[^/]+)/[^?]*(\?.*)?$#\1/\2#')"   # same server and credentials, without a database path
echo "restoring ${SRC_DB} -> ${TARGET_DB} (existing collections in ${TARGET_DB} will be dropped)"
mongorestore --uri "$BASE_URI" --archive="$FILE" --gzip --drop --quiet --nsInclude="${SRC_DB}.*" --nsFrom="${SRC_DB}.*" --nsTo="${TARGET_DB}.*"
echo "restore complete. Next: npm run db:indexes -w @webtivora/api"
