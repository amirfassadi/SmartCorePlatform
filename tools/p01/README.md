# P01 local Development

This launcher is a local-only Development/Testing tool. It starts the existing
SmartCoreIdentity API, optional SmartCoreBusiness read host, shared Identity BFF
hosts and HTTPS loopback ingress for Araz, Faghihyar, or both. It does not add a
Person/session/Business authority, send real SMS, or bypass Identity release
gates. Domain source and migrations stay in their owning repositories.

## Supported hosts

The launcher runs on Windows and on Linux. Every executable it resolves is platform-suffixed
(`initdb`, `pg_ctl`, `pg_isready`, `psql`, `dotnet`, the Python venv interpreter, `openssl`), and the
PostgreSQL, OpenSSL, .NET and browser candidates include the usual Linux locations. Overrides:

- `P01_POSTGRES_BIN` (searched first; Linux examples: `/usr/lib/postgresql/18/bin`, `/usr/pgsql-18/bin`)
- `SMARTCORE_DOTNET` (for example `~/.dotnet/dotnet`)
- `P01_OPENSSL_BIN`, `PYTHON`, `SMARTCORE_BROWSER_EXECUTABLE`

`test-bff-recovery` still refuses to start outside Linux: Identity's private recovery operator socket
is a Unix socket by design, and the host guard is not removed to make a test pass.

The acceptance launcher always needs all seven sibling repositories under `repos/`, including for
`test-bff-recovery`, because it restores Business, Capability, Inventory and Growth dependencies and
provisions their test databases before the Identity/BFF journey runs.

## Prerequisites

- Windows PowerShell 5.1 or newer, or a Linux shell.
- Node.js 24.
- Python 3.11+ (the acceptance runner creates a private venv under the P01 local
  data directory and installs the pinned Identity development requirements).
- PostgreSQL 18 server/client binaries (`initdb.exe`, `pg_ctl.exe`, `psql.exe`).
- OpenSSL (Git for Windows' `usr\bin` is auto-detected; otherwise set
  `P01_OPENSSL_BIN` in `.env.local`).
- Chromium, Chrome or Edge for live browser acceptance (if none is installed,
  Playwright attempts to download its pinned Chromium build).
- The .NET SDK selected by `repos\SmartCoreIdentity\global.json` (10.0.100 with
  `latestFeature` roll-forward). A per-user installation is supported at
  `%USERPROFILE%\.dotnet`.

Run from the workspace root. Copy `.env.example` to `.env.local` and set
`P01_POSTGRES_BIN` to the installed PostgreSQL `bin` folder if automatic
discovery does not find it:

```powershell
Copy-Item .\repos\SmartCorePlatform\tools\p01\.env.example .\repos\SmartCorePlatform\tools\p01\.env.local
notepad .\repos\SmartCorePlatform\tools\p01\.env.local
node .\repos\SmartCorePlatform\tools\p01\p01.mjs doctor
```

If .NET 10 is not installed, install the SDK selected by `global.json` for the
current Windows user, then open a fresh PowerShell session:

```powershell
$installer = Join-Path $env:TEMP "dotnet-install.ps1"
Invoke-WebRequest -UseBasicParsing https://dot.net/v1/dotnet-install.ps1 -OutFile $installer
& $installer -Channel 10.0 -InstallDir (Join-Path $env:USERPROFILE ".dotnet")
Remove-Item -LiteralPath $installer
```

## Initialize, migrate and test

The first initialization creates a dedicated PostgreSQL cluster under
`%LOCALAPPDATA%\SmartCorePlatform\P01`, listening only on `127.0.0.1:55432`.
It does not modify or stop an existing PostgreSQL Windows service. Database
passwords and Identity development keys are generated locally and stored
in a local credentials file whose ACL is restricted to the current Windows
user; they are never printed or checked into the repository. Development and
test use separate persistent databases. P01 also provisions a dedicated
`smartcore_faghih_bff_dev` database for Faghih's BFF session store.

### Order of the commands from a fresh checkout

`db-init` is not self-contained on a fresh checkout. It provisions the module roles and
databases through `repos/SmartCoreBusiness/scripts/provisionLocalPostgres.js`, which imports
`pg`; with no `node_modules` in that repository the first database consumer fails with
`ERR_MODULE_NOT_FOUND`. Install the locked Business dependencies first, from the Business
repository itself, and only then initialize:

```bash
(cd repos/SmartCoreBusiness && npm ci --no-audit --no-fund)
node ./repos/SmartCorePlatform/tools/p01/p01.mjs doctor
node ./repos/SmartCorePlatform/tools/p01/p01.mjs db-init
node ./repos/SmartCorePlatform/tools/p01/p01.mjs test-bff-recovery   # Linux only
```

`prepare` is not a substitute for that bootstrap: it provisions the same databases and
therefore already requires `db-init`. `test-bff-recovery` installs its own npm/.NET/Python
dependencies (Business, BusinessCapability, Inventory, the Identity browser applications and
Playwright Chromium) and builds them before the journey starts, so the sequence above only
adds the single install that has to happen before the first database consumer.

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs db-init
node .\repos\SmartCorePlatform\tools\p01\p01.mjs prepare
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-introductions
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-dual
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-recovery
node .\repos\SmartCorePlatform\tools\p01\p01.mjs verify-persistence
```

`prepare` uses `npm ci` for Business and BusinessCapability, locked .NET
restore/build, the existing Identity migration path, and the versioned Business
and LegalServices migration runners. LegalServices roles are restricted,
non-owner, non-BYPASSRLS logins; Business RLS read access is provisioned only
after its migration exists. `test` runs Business unit and live PostgreSQL tests,
then LegalServices unit and restricted-runtime integration tests against the
separate `smartcore_business_test` database, and the Identity test harness
against the separate disposable `smartcore_identity_test` database. The harness
reset opt-in is scoped only to that named test database; development databases
are not cleared. Missing Business admin/runtime test URLs are errors, not skips.
The launcher adds the SDK selected by Identity's `global.json` to the test
process `PATH`, so tests that start child `dotnet` processes use the same SDK.
The tests verify two businesses/owners, a shared customer, revoked
membership, no/mismatched context, strict runtime role flags/table ownership,
cross-tenant RLS, and pool cleanup after success, database error and rollback.
LegalServices additionally verifies checksum migration replay, restricted role
privileges, same-business concurrent PartyAssertion deduplication,
cross-business non-uniqueness/isolation, correction history, active-membership
revocation and unchanged Identity account counts. Its fixture rows are removed
from the isolated test database. This slice does not expose a case API or grant
issuer.

The P01 provisioner creates a dedicated Identity migration login and a
non-owner Identity runtime login. Identity and BFF migrations are applied
explicitly with the migration login; Testing hosts use the runtime login and
fail startup if it can create databases/schema objects or if the expected
migration version is missing.

`test-bff` uses only the isolated `smartcore_identity_test`,
`smartcore_business_test`, `smartcore_commerce_test`, and
`smartcore_inventory_test` databases. It restores locked npm/.NET/Python
dependencies, builds the Identity API, BFF and browser app, and runs B1/B2 with
the PostgreSQL-backed Identity, Business, Commerce catalog, Inventory, and BFF
HTTP hosts. The Inventory write checks exercise the live
Identity-session → active Business owner authorization → Commerce reference
validation → Inventory PostgreSQL path, including non-owner/cross-Business
denials, invalid references and unit-step mismatch, replay conflict, concurrent
retry, and unchanged database state after rejection. A stock-owning Person must
be active in the target Business but need not be its Business owner; foreign
Business owner references and inactive Persons are rejected. Owner-only is the
product decision dated 2026-12-04; it does not decide Inventory read access or
when ownership transfers.

Chromium also checks the Araz mobile/password login, authorized-store display,
URL/businessId and role tampering rejection, secure opaque cookie, absence of
browser token storage, logout and stale-session rejection. The same run checks
the existing Identity browser-to-BFF flow. Fixtures use only the isolated test
databases; the Commerce reference fixture is provisioned only in
`smartcore_commerce_test`. They do not create an alternate identity or
owner-provisioning path. OTP codes come only from Identity's protected
development inbox, never an SMS provider. The private test build explicitly
enables the existing accounts and registration UI flags and marks the build as
test-only; this does not change source configuration or any production release
gate. The owner browser flow also configures the existing Business capability
selection, verifies the Service+Commerce composition, rejects unsupported and
cross-Business selections, and restores the fixture's original selection. The
test command does not reset or migrate Development databases.

`test-bff-introductions` runs the focused B1 customer-introductions HTTP path
against the same isolated Identity and Business test databases and synthetic
accounts. It deliberately disables Growth, Inventory, Chromium, and B2 so the
Business introducer feature gate is verified independently; it stops after
checking the pending relationship and verified contact response. It is not a
full `test-bff` acceptance.

For opt-in Growth referral acceptance, set `P01_GROWTH_REFERRAL_E2E=yes`
before `test-bff`. P01 provisions restricted Growth migration/runtime roles and
`smartcore_growth_test` only in its dedicated local PostgreSQL cluster, runs
the Growth migrations, and starts the private Growth receiver against that
database. The Araz Chromium flow issues and resolves through the authenticated
BFF, revokes a second referral, registers a new person through the BFF with the
issued token, and verifies Ready/outbox delivery and attribution directly in
Growth PostgreSQL. It also checks invalid/revoked-token signup fallback and
retry after a temporary Growth outage. OTPs come from the protected Identity
Development inbox; this does not send SMS or email. By default `test-bff` also
runs the complete Inventory write acceptance. To isolate B1 Business/Araz
invitation browser acceptance from an independently blocked Inventory slice,
set `P01_SKIP_INVENTORY_WRITE_E2E=yes`; the runner prints an explicit skip
notice and this invocation must not be reported as a full `test-bff` pass.
Use a distinct
`LOCALAPPDATA`, `P01_POSTGRES_PORT`, and `SMARTCORE_E2E_PORT_OFFSET` when a P01
Development instance is already active. The test runner cleans up only its own
HTTP/Chromium processes; it does not stop or modify the separate Development
cluster. To rerun only the B2 HTTP/Chromium acceptance after the database has
been initialized, use `test-bff-growth-referral`; it does not repeat B1.

Example from PowerShell (use a new, empty local root):

```powershell
$env:LOCALAPPDATA = Join-Path $env:TEMP "SmartCore-P01-Growth-Test"
$env:P01_POSTGRES_PORT = "55441"
$env:P01_POSTGRES_BIN = "D:\Program Files\PostgreSQL\18\bin"
$env:SMARTCORE_E2E_PORT_OFFSET = "21000"
$env:P01_GROWTH_REFERRAL_E2E = "yes"
$env:SMARTCORE_DOTNET = "E:\miranco.project\SmartCorePlatform\.dotnet\dotnet.exe"
node .\repos\SmartCorePlatform\tools\p01\p01.mjs db-init
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-growth-referral
```

`test-bff-dual` runs the live B1/B2 suite without starting, stopping, or
restarting the existing PostgreSQL cluster. It uses the named test databases,
including the dedicated `smartcore_faghih_bff_test` session store, and adds
real-Chromium login/logout, CSRF, cross-origin and host-only session-isolation
checks for both HTTPS origins. Its B1 owner fixture is cleaned from the test
Business database, but the B1 after-restart persistence proof is intentionally
not claimed in this no-restart mode.

The test listeners default to the established P01 ports, but can be moved
without changing source or stopping existing services. Set
`SMARTCORE_E2E_PORT_OFFSET` to shift all default test ports (for example,
`20000`), or override individual listeners with
`SMARTCORE_IDENTITY_E2E_PORT`, `SMARTCORE_BUSINESS_E2E_PORT`,
`SMARTCORE_BFF_E2E_PORTS`, `SMARTCORE_FAGHIH_BFF_E2E_PORTS`,
`SMARTCORE_ARAZ_INGRESS_E2E_PORT`, `SMARTCORE_FAGHIH_INGRESS_E2E_PORT`,
`SMARTCORE_FAGHIH_FRONTEND_E2E_PORT`, and
`SMARTCORE_IDENTITY_WEB_E2E_PORT`. Browser origins can use
`SMARTCORE_ARAZ_E2E_HOST` and `SMARTCORE_FAGHIH_E2E_HOST`; both must be
loopback hosts and must differ so their host-only session cookies remain
isolated. The runner checks all selected loopback listeners before starting
children and reports collisions without stopping a process. It cleans up only
the process IDs it starts.

For example, in PowerShell:

```powershell
$env:SMARTCORE_E2E_PORT_OFFSET = "20000"
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-dual
Remove-Item Env:\SMARTCORE_E2E_PORT_OFFSET
```

`test-bff-recovery` runs the existing B3 account-recovery HTTP and Chromium
journey against the isolated Identity test database. Its private browser build
enables the existing recovery UI flag for that test process only; production
configuration and Identity's public-release gates remain unchanged. It covers
one-time recovery-code enrollment, verified-contact plus recovery-code reset,
uniform reset initiation, session fencing, old-session rejection and replacement
enrollment. The test reads OTPs only from the protected Development inbox and
never sends real SMS.
This runner requires Linux because Identity's private recovery operator socket
is intentionally Linux-only; on other platforms it stops before starting
services. Do not remove that host guard to make the test pass.

The Business migration runner (`npm run migrate`) requires
`BUSINESS_MIGRATION_DATABASE_URL`, accepts only the restricted migration role,
serializes concurrent runs, applies each SQL migration and checksum record in a
transaction, and refuses edits to an already applied migration. It never drops
or resets a database. `business.schema_versions` is the authoritative ledger.
Runtime uses only `smartcore_business_runtime_login`, which cannot create roles
or databases, bypass RLS, or own Business tables. Business table RLS requires
transaction-local `app.business_id` and `app.person_id`; neither
`organizationId` nor caller-provided role fields substitute for those values.

The LegalServices migration runner is invoked by P01 with
`smartcore_capability_migrator`; it applies versioned SQL and SHA-256 ledger
entries in one advisory-locked transaction and refuses an edited applied
migration. `smartcore_capability_runtime_login` has only the specific
PartyAssertion/grant reads and Party operations needed by the repository; it
cannot issue grants, modify `identity_person_id`, own module tables or bypass
RLS. Use `node .\repos\SmartCorePlatform\tools\p01\p01.mjs test` for the
supported test path; do not point module scripts at development or production
databases.

## Start and health-check local hosts

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5081/health/live
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5081/health/ready
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5180/health/ready
node .\repos\SmartCorePlatform\tools\p01\p01.mjs status
```

Select the shell explicitly; the original no-argument `start` remains an Araz
alias. `both` starts both brands without changing their origins:

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start araz
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start faghih
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start both
```

In Development, Araz remains at `https://localhost:7443/`; Faghih runs at
`https://127.0.0.2:7444/` and its static shell listens privately on
`127.0.0.1:4173`. The loopback IPs deliberately differ: cookie scope ignores
ports, so using two ports on `localhost` would not isolate host-only session
cookies. Each ingress uses its own loopback certificate and BFF pair. Faghih's
BFF pair uses its own session MAC/material keys and Data Protection key ring.
Both brands retain Secure, HttpOnly, SameSite=Lax, Path=/ host-only cookies,
same-origin CSRF and exact HTTPS origin validation. The browser receives no
bearer token or service key.

The local certificates are private to this P01 setup; trust them only for local
development. `status` validates both BFF and ingress health. `stop` only stops
the recorded application processes and does not stop PostgreSQL or remove data.
If an old service record has no live recorded process IDs, the launcher archives
that record before starting; it will not overwrite a record with live PIDs.

If `p01 status` reports an older P01 service set already running, first use
`node .\repos\SmartCorePlatform\tools\p01\p01.mjs stop` to stop only its
recorded application processes, then run `start` again. This does not stop
PostgreSQL or remove data; do not use `db-stop` just to refresh the web hosts.

Identity, Business, both BFF hosts, the Faghih static shell and HTTPS ingress
bind only to loopback in Development. Logs and encrypted local state remain under
`%LOCALAPPDATA%\SmartCorePlatform\P01`. `stop` only stops the recorded
Identity/Business/BFF/ingress process IDs; `db-stop` only stops the dedicated
P01 PostgreSQL cluster. Normal start/restart preserves both databases.
No database cleanup or reset command is provided. If test data needs removal,
use only an explicitly disposable `smartcore_business_test` database after
checking the database name; never point cleanup at development or production.

The local Identity/Business health checks prove their existing Development
hosts and databases are available. `test-bff` additionally exercises the
existing BFF and Araz browser path against isolated PostgreSQL test databases;
it does not prove registration delivery, real SMS or public release eligibility.
D01's local revision-set criteria are accepted; P01 remains `in_progress`
pending its shared-deployment target and the open I01/P02 acceptance gates.
