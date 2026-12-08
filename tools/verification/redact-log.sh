#!/usr/bin/env bash
# Produces a shareable copy of an acceptance log by replacing credential-shaped values.
# Reads the named files (or standard input) and writes the redacted text to standard output.
# The input file is never modified: the local original stays available for the owner.
#
# Covered shapes:
#   Password=...            PGPASSWORD=...        (connection strings, environment dumps)
#   PASSWORD '...' / Password '...'                (SQL statements in an xtrace log)
#   postgres://user:secret@host                     (database URLs)
#   x-access-token:...      Authorization: Basic ...  (git and HTTP headers)
set -euo pipefail

redact() {
  sed -E \
    -e 's/([Pp][Gg][Pp][Aa][Ss][Ss][Ww][Oo][Rr][Dd])=[^;[:space:]]*/\1=***/g' \
    -e 's/([Pp][Aa][Ss][Ss][Ww][Oo][Rr][Dd])=[^;[:space:]]*/\1=***/g' \
    -e "s/([Pp][Aa][Ss][Ss][Ww][Oo][Rr][Dd]) '[^']*'/\1 '***'/g" \
    -e 's#([Pp][Oo][Ss][Tt][Gg][Rr][Ee][Ss]([Qq][Ll])?://)[^@/[:space:]]*@#\1***@#g' \
    -e 's/([Xx]-[Aa][Cc][Cc][Ee][Ss][Ss]-[Tt][Oo][Kk][Ee][Nn]:)[A-Za-z0-9._-]+/\1***/g' \
    -e 's/([Aa][Uu][Tt][Hh][Oo][Rr][Ii][Zz][Aa][Tt][Ii][Oo][Nn]: [Bb][Aa][Ss][Ii][Cc] )[A-Za-z0-9+/=._-]+/\1***/g'
}

if [ "$#" -eq 0 ]; then
  redact
else
  for file in "$@"; do
    redact < "$file"
  done
fi
