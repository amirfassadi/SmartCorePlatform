#!/usr/bin/env bash
# Self-test for tools/verification/redact-log.sh.
# Uses only synthetic data: no real acceptance log and no real credential is read.
# Fails when a synthetic credential survives redaction, or when redaction destroys the
# structural text an acceptance log is read for.
set -euo pipefail
HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT

# Synthetic values. None of these is a real credential.
SYNTH_PG_PASSWORD="Q2hlbGxvU3ludGhldGljMTIz"
SYNTH_CONN_PASSWORD="Zx9Qw2Lm7Tn4"
SYNTH_SQL_PASSWORD="S3cr3tP4ss"
SYNTH_URL_PASSWORD="Pa55w0rdX"
SYNTH_BASIC_TOKEN="eC1hY2Nlc3MtdG9rZW46YWJjZGVm"
SYNTH_DOT_TOKEN="ghp_abcdefghij"

cat > "$TMP/synthetic.log" <<LOG
+ admin -c 'CREATE ROLE smartcore_identity_migrator LOGIN PASSWORD '$SYNTH_SQL_PASSWORD' NOSUPERUSER'
MIGRATOR_CONN="Host=127.0.0.1;Port=55490;Username=smartcore_identity_migrator;Password=$SYNTH_CONN_PASSWORD;Database=identity_fresh"
+ PGPASSWORD=$SYNTH_PG_PASSWORD /usr/lib/postgresql/18/bin/psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55490 -U p01_admin -d postgres
SMARTCORE_TEST_DB=postgresql://smartcore_identity_runtime:$SYNTH_URL_PASSWORD@127.0.0.1:55490/identity_fresh
+ git -c http.https://github.com/.extraheader=AUTHORIZATION: basic $SYNTH_BASIC_TOKEN fetch --depth 1 origin abc
remote: https://x-access-token:$SYNTH_DOT_TOKEN@github.com/amirfassadi/SmartCoreBusiness.git
== case 1: fresh database, official CLI migration twice ==
SELECT array_agg(version ORDER BY version) AS bff_versions FROM bff_schema_versions
 bff_versions
--------------
 {1,2,3,4,5,6,7,10}
(1 row)
BFF migration acceptance passed: [identity_fresh] 27 checks
RESULT: 323 checks passed. Backend: PostgreSQL (caller-provided)
IDENTITY ACCEPTANCE PASSED
LOG

"$HERE/redact-log.sh" "$TMP/synthetic.log" > "$TMP/redacted.log"

status=0
for secret in "$SYNTH_PG_PASSWORD" "$SYNTH_CONN_PASSWORD" "$SYNTH_SQL_PASSWORD" \
              "$SYNTH_URL_PASSWORD" "$SYNTH_BASIC_TOKEN" "$SYNTH_DOT_TOKEN"; do
  if grep -qF -- "$secret" "$TMP/redacted.log"; then
    echo "FAIL a synthetic credential survived redaction" >&2
    status=1
  fi
done

# Structural evidence must survive: the log stays readable and auditable.
for expected in "CREATE ROLE smartcore_identity_migrator LOGIN PASSWORD '***'" \
                "Password=***" \
                "PGPASSWORD=***" \
                "postgresql://***@127.0.0.1:55490/identity_fresh" \
                "AUTHORIZATION: basic ***" \
                "x-access-token:***" \
                "== case 1: fresh database, official CLI migration twice ==" \
                "bff_versions" \
                "{1,2,3,4,5,6,7,10}" \
                "BFF migration acceptance passed: [identity_fresh] 27 checks" \
                "RESULT: 323 checks passed. Backend: PostgreSQL (caller-provided)" \
                "IDENTITY ACCEPTANCE PASSED"; do
  if ! grep -qF -- "$expected" "$TMP/redacted.log"; then
    echo "FAIL expected redacted text is missing: $expected" >&2
    status=1
  fi
done

if [ "$status" -ne 0 ]; then
  echo "REDACTION SELF-TEST FAILED" >&2
  exit 1
fi
echo "REDACTION SELF-TEST PASSED: 6 synthetic credentials removed, 12 structural lines preserved"
