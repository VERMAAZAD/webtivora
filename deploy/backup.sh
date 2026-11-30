#!/usr/bin/env bash
# Compressed MongoDB backup with retention.   Usage: MONGODB_URI=... deploy/backup.sh [backup_dir] [keep_days]
# Atlas users: prefer Atlas continuous/cloud backups; use this script for an additional off-site copy.
set -euo pipefail
: "${MONGODB_URI:?MONGODB_URI is required}"
DIR="${1:-/var/backups/webtivora}"; KEEP="${2:-14}"
umask 077; mkdir -p "$DIR"
FILE="$DIR/webtivora-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"
mongodump --uri "$MONGODB_URI" --archive="$FILE" --gzip --quiet     # the URI (with its password) is never echoed
[ -s "$FILE" ] || { echo "backup is empty, aborting" >&2; rm -f "$FILE"; exit 1; }
find "$DIR" -name 'webtivora-*.archive.gz' -mtime "+$KEEP" -delete
echo "backup ok: $FILE ($(du -h "$FILE" | cut -f1)); kept last $KEEP days"
# Copy $FILE off the server too (rclone/S3/another host); a backup on the same disk is not a backup.
