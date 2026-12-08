#!/usr/bin/env bash
# Isolated acceptance for the Identity BFF runtime-privilege migration (version 10).
# Creates its own PostgreSQL cluster on a private port, never touches Development.
# Linux/macOS and Windows (Git Bash) share this script; PostgreSQL binaries come from
# P01_POSTGRES_BIN or the platform defaults.
set -euo pipefail
# Command tracing stays off: this script generates passwords and connection strings,
# and an xtrace log would publish both. The step labels below give the same progress
# information without the sensitive values.

HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
IDENTITY_ROOT=${IDENTITY_ROOT:?set IDENTITY_ROOT to the SmartCoreIdentity checkout}
PREVIEW_ROOT=${PREVIEW_ROOT:?set PREVIEW_ROOT to the checkout that carries the preview 007 lineage}
DOTNET=${SMARTCORE_DOTNET:-dotnet}
PORT=${P01_IDENTITY_ACCEPTANCE_PORT:-55490}
TEMP_ROOT=${TEMP_ROOT:-$(mktemp -d)}
PGDATA="$TEMP_ROOT/pgdata"
LOGDIR="$TEMP_ROOT/logs"
ADMIN_PASSWORD=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
RUNTIME_PASSWORD=$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)

cleanup() {
  local status=$?
  if [ -n "${PGCTL:-}" ] && [ -f "$PGDATA/PG_VERSION" ]; then
    "$PGCTL" -D "$PGDATA" -m immediate stop >/dev/null 2>&1 || true
  fi
  if [ $status -eq 0 ] && [ "${KEEP_HARNESS_DATA:-no}" != "yes" ]; then rm -rf -- "$TEMP_ROOT"; fi
  echo "harness temp root: $TEMP_ROOT (status $status)"
  exit $status
}
trap cleanup EXIT

if [ -n "${P01_POSTGRES_BIN:-}" ]; then PGBIN="$P01_POSTGRES_BIN"; else
  for candidate in "/d/Program Files/PostgreSQL/18/bin" "/c/Program Files/PostgreSQL/18/bin" /usr/lib/postgresql/18/bin /usr/local/pgsql/bin; do
    if [ -d "$candidate" ]; then PGBIN="$candidate"; break; fi
  done
fi
[ -n "${PGBIN:-}" ] || { echo "PostgreSQL 18 bin directory not found; set P01_POSTGRES_BIN" >&2; exit 1; }
suffix=""; case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) suffix=".exe";; esac
INITDB="$PGBIN/initdb$suffix"; PGCTL="$PGBIN/pg_ctl$suffix"; PSQL="$PGBIN/psql$suffix"; READY="$PGBIN/pg_isready$suffix"
mkdir -p "$LOGDIR"

echo "== build =="
"$DOTNET" build "$IDENTITY_ROOT/src/SmartCore.Identity.Bff.Host/SmartCore.Identity.Bff.Host.csproj" -v minimal
"$DOTNET" build "$IDENTITY_ROOT/tests/SmartCore.Identity.Tests/SmartCore.Identity.Tests.csproj" -v minimal
BFF_BIN=$(ls -d "$IDENTITY_ROOT"/src/SmartCore.Identity.Bff.Host/bin/Debug/net10.0)
TESTS_BIN=$(ls -d "$IDENTITY_ROOT"/tests/SmartCore.Identity.Tests/bin/Debug/net10.0)
test -f "$BFF_BIN/bff-database/010_protected_runtime_privileges_enforcement.sql"
echo "SQL010 present in the real build artifact: $BFF_BIN/bff-database"

echo "== isolated cluster =="
"$INITDB" -D "$PGDATA" -U p01_admin -A trust -E UTF8 >"$LOGDIR/initdb.log" 2>&1
"$PGCTL" -D "$PGDATA" -l "$LOGDIR/postgres.log" -o "-h 127.0.0.1 -p $PORT -c listen_addresses=127.0.0.1" start >"$LOGDIR/pgctl-start.log" 2>&1
for _ in $(seq 1 30); do "$READY" -h 127.0.0.1 -p "$PORT" -d postgres >/dev/null 2>&1 && break; sleep 1; done
export PGPASSWORD=""
admin() { "$PSQL" -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p "$PORT" -U p01_admin -d postgres "$@"; }
sql_db() { local db=$1; shift; "$PSQL" -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p "$PORT" -U p01_admin -d "$db" "$@"; }
# Applied legacy versions must be owned by the migration login, exactly as an earlier run would have left them.
migrator_sql() { local db=$1; shift; PGPASSWORD="$ADMIN_PASSWORD" "$PSQL" -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p "$PORT" -U smartcore_identity_migrator -d "$db" "$@"; }

admin -c "CREATE ROLE smartcore_identity_migrator LOGIN PASSWORD '$ADMIN_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS"
admin -c "CREATE ROLE smartcore_identity_runtime LOGIN PASSWORD '$RUNTIME_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS"
for db in identity_fresh identity_lineage_branch identity_lineage_preview; do
  admin -c "CREATE DATABASE $db OWNER smartcore_identity_migrator"
done

MIGRATOR_CONN="Host=127.0.0.1;Port=$PORT;Username=smartcore_identity_migrator;Password=$ADMIN_PASSWORD;Database="
RUNTIME_CONN="Host=127.0.0.1;Port=$PORT;Username=smartcore_identity_runtime;Password=$RUNTIME_PASSWORD;Database="

identity_migrate() {
  local db=$1
  ConnectionStrings__Identity="${RUNTIME_CONN}${db}" \
  ConnectionStrings__IdentityMigration="${MIGRATOR_CONN}${db}" \
  ASPNETCORE_ENVIRONMENT=Testing \
  "$DOTNET" run --no-build --no-launch-profile --project "$IDENTITY_ROOT/src/SmartCore.Identity.Api" -- --migrate
}
bff_migrate() {
  local db=$1
  ConnectionStrings__Bff="${RUNTIME_CONN}${db}" \
  ConnectionStrings__BffMigration="${MIGRATOR_CONN}${db}" \
  ASPNETCORE_ENVIRONMENT=Testing \
  "$DOTNET" run --no-build --no-launch-profile --project "$IDENTITY_ROOT/src/SmartCore.Identity.Bff.Host" -- --migrate
}
hygiene() {
  local db=$1
  sql_db "$db" -v ON_ERROR_STOP=1 -c "SELECT array_agg(version ORDER BY version) AS identity_versions FROM schema_versions"
  sql_db "$db" -c "SELECT array_agg(version ORDER BY version) AS bff_versions FROM bff_schema_versions"
}

echo "== case 1: fresh database, official CLI migration twice =="
identity_migrate identity_fresh
bff_migrate identity_fresh
hygiene identity_fresh
bff_migrate identity_fresh
hygiene identity_fresh

BRANCH_DB="$IDENTITY_ROOT/src/SmartCore.Identity.Bff/bff-database"
PREVIEW_DB="$PREVIEW_ROOT/src/SmartCore.Identity.Bff/bff-database"

echo "== case 2: upgrade from the branch lineage of version 7 =="
identity_migrate identity_lineage_branch
for f in 001_bff_sessions 002_refresh_admission 003_refresh_circuit 004_circuit_recovery_logout 005_logout_completion 006_runtime_privileges 007_protected_runtime_privileges; do
  migrator_sql identity_lineage_branch -f "$BRANCH_DB/$f.sql" >/dev/null
done
hygiene identity_lineage_branch
bff_migrate identity_lineage_branch
hygiene identity_lineage_branch

echo "== case 3: upgrade from the preview lineage (007 preview + 008 + 009) =="
identity_migrate identity_lineage_preview
for f in 001_bff_sessions 002_refresh_admission 003_refresh_circuit 004_circuit_recovery_logout 005_logout_completion 006_runtime_privileges; do
  migrator_sql identity_lineage_preview -f "$BRANCH_DB/$f.sql" >/dev/null
done
for f in 007_protected_preview_runtime 008_identity_preview_runtime_restrictions 009_reapply_identity_preview_runtime_restrictions; do
  migrator_sql identity_lineage_preview -f "$PREVIEW_DB/$f.sql" >/dev/null
done
hygiene identity_lineage_preview
bff_migrate identity_lineage_preview
hygiene identity_lineage_preview

echo "== readiness and protected-table ACLs through the real BffStore code =="
for db in identity_fresh identity_lineage_branch identity_lineage_preview; do
  SMARTCORE_BFF_MIGRATION_DB="${MIGRATOR_CONN}${db}" \
  SMARTCORE_BFF_RUNTIME_DB="${RUNTIME_CONN}${db}" \
  SMARTCORE_BFF_ACCEPTANCE_LABEL="$db" \
  "$DOTNET" "$TESTS_BIN/SmartCore.Identity.Tests.dll" --bff-migration-acceptance \
    2>&1 | tee "$LOGDIR/bff-acceptance-$db.log"
done

echo "== identity/BFF harness on the disposable test database =="
admin -c "CREATE DATABASE smartcore_identity_test OWNER smartcore_identity_migrator"
SMARTCORE_TEST_DB="${MIGRATOR_CONN}smartcore_identity_test" \
SMARTCORE_TEST_RUNTIME_DB="${RUNTIME_CONN}smartcore_identity_test" \
SMARTCORE_TEST_ALLOW_RESET=yes \
"$DOTNET" "$TESTS_BIN/SmartCore.Identity.Tests.dll" 2>&1 | tee "$LOGDIR/identity-harness.log"

echo "== suite summaries (each taken from its suite's own summary line) =="
if ! grep -hE '^(RESULT:|BFF migration acceptance passed)' "$LOGDIR"/*.log; then
  echo "no suite summary line was emitted; these suites do not expose one" >&2
fi

echo "IDENTITY ACCEPTANCE PASSED"
