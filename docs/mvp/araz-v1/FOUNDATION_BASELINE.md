# Araz v1 Foundation Baseline

## Baseline

- Product authority: `MVP_FINAL.txt` version 1.0.
- D01's reviewed local revision set is accepted; exact repository branches and
  full commit IDs are recorded in
  [`ARAZ_D01_REVISION_SET_2026-12-07.json`](../../../../../../copilot-reports/ARAZ_D01_REVISION_SET_2026-12-07.json).
- The pinned repositories are SmartCorePlatform, arazgoldgalery,
  SmartCoreIdentity, SmartCoreBusiness, SmartCoreBusinessCapability,
  SmartCoreInventory and SmartCoreGrowth. Their dedicated `d01/2026-12-07-*`
  branches are local-only; no push, merge, deployment or remote CI was run.
- Runtime prerequisites:
  - Node.js 24 is available.
  - The workspace-local `E:\miranco.project\SmartCorePlatform\.dotnet\dotnet.exe`
    provides SDK `10.0.100`, matching `SmartCoreIdentity/global.json`.
  - PostgreSQL `18.6` and OpenSSL `3.5.7` are available. P01 and module
    integration checks use isolated test databases/clusters; Development
    databases and services were preserved.
  - Identity public release and real SMS remain blocked by its existing release gates.

## Implemented boundary

- `SmartCorePlatform/contracts/araz-v1/business-access-v1.json` defines the server
  identity/business context contract.
- `SmartCorePlatform/contracts/araz-v1/openapi.yaml` defines the read contract only.
  It does not make client-provided `businessId` an authorization claim.
- `SmartCoreBusiness/database/001_araz_business_foundation.sql` creates the
  persistent Business foundation, owner/customer relationships and RLS policies.
- `SmartCoreBusiness/src/storage/postgresBusinessRepository.js` provides the
  PostgreSQL repository adapter. It requires transaction-scoped business context.

## Identity / Business read increment — 2026-11-29

- Business now has an `IdentitySessionClient` consuming the existing Identity
  `/me` endpoint, an injectable HTTP read handler and a PostgreSQL membership
  projection. Client Person/role headers never establish authorization.
- Customer output is limited to Business display data and their own Person
  reference. Organization ID is restricted to verified owners.
- All 25 Node tests passed, including both real PostgreSQL tests, with zero skips.
  Identity responses were simulated; no live .NET host was run.
- See `SmartCoreBusiness/docs/IDENTITY_BUSINESS_ACCESS.md` for the session resolver
  contract, runtime role requirements, test procedure and remaining work.

## Not implemented

- HTTP application hosts and browser pages.
- Wiring the new read adapter into the existing C# opaque-session BFF and testing
  the complete browser/Identity/Business flow. I01 and P02 remain partial.
- Invitation, introducer approval, customer status transitions and announcements.
- Finance, Inventory, Communication and Trading implementation.

## D01 — Araz v1 execution baseline (2026-11-30, +03:30)

This section records the workspace state inspected for D01. A branch and commit
identify source snapshots; they do not prove that snapshots are mutually
compatible. No branch was changed, merged, reset, or committed in this run.

| Repository / ownership | Local path | Branch | HEAD | Baseline evidence |
|---|---|---|---|---|
| SmartCorePlatform — shared contracts and execution conventions | `E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform` | `codex/unified-console` | `ced09c3bf78d35cb259c2f74ef4243b673f366ac` | Clean relative to upstream, but has pre-existing local changes and untracked `contracts/` and `docs/mvp/`; do not treat these as commit content. |
| arazgoldgalery — Araz web frontend only | `E:\miranco.project\SmartCorePlatform\repos\arazgoldgalery` | `main` | **No commit** | Empty working tree and no local source files. The configured `origin/main` is gone locally. Agent checkpoint refs also point to empty trees, not usable frontend revisions. |
| SmartCoreIdentity — Person, authentication, contact verification and sessions | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreIdentity` | `codex/unified-identity-ui` | `dee9693985fb586c3bbc99841a10b57a41c64d7c` | Ahead of upstream by 2 commits; pre-existing tracked and untracked changes. Existing BFF and `/me` code was inspected, but a live .NET host was not run. |
| SmartCoreBusiness — Business, membership, invitations and announcements | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreBusiness` | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` | Pre-existing tracked and untracked changes. The existing read adapter consumes the current Identity session through server-side code; tests passed with PostgreSQL tests skipped because no test URL was configured. |
| SmartCoreBusinessCapability / Trading — capability semantics and Araz trade lifecycle | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreBusinessCapability` | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | Pre-existing untracked `docs/mvp/`; current source and passing tests cover Service, not Araz Trading. |
| SmartCoreFinance — accounts, settlement and financial obligations | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreFinance` | `main` | `ac7186cf2f1233b8b5461931694c9e7494b32505` | Pre-existing untracked `docs/mvp/`; no implementation compatibility was established. |
| SmartCoreInventory — physical quantity, ownership, movement and reservation | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreInventory` | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | Pre-existing untracked `docs/mvp/`; no implementation compatibility was established. |
| SmartCoreCommunication — durable communication and delivery | `E:\miranco.project\SmartCorePlatform\repos\SmartCoreCommunication` | `main` | `27bca416e4479469272fadaf12f6ce1bbe1456be` | Pre-existing untracked `docs/mvp/`; no implementation compatibility was established. |

The shared workspace root (`E:\miranco.project\SmartCorePlatform`) is not the
Platform repository. `SmartCorePlatform.code-workspace` points to the frontend
repository above. `ArazGoldGalery-Front` is an empty, non-repository directory;
it is not a substitute for `repos/arazgoldgalery`. No `AGENTS.md` was found in
the workspace, applicable parent directories, or the involved repositories.

### Ownership and target boundaries

- `SmartCoreIdentity` owns Person, authentication, contact verification and
  sessions. Araz consumes that existing identity; it must not create parallel
  accounts, OTP, credentials or sessions.
- `SmartCoreBusiness` owns Business records, owner/customer/introducer
  relationships, membership and invitations. Araz consumes this existing
  Business authority; no duplicate store or membership model belongs in the
  frontend or Platform.
- `SmartCoreBusinessCapability` owns commercial capability semantics. Araz
  Trading belongs here; existing Commerce/Service code does not establish that
  Araz Trading is implemented.
- `SmartCoreFinance` owns accounts, financial obligations and settlement data.
- `SmartCoreInventory` owns physical stock, locations, ownership, movements and
  reservations.
- `SmartCoreCommunication` owns durable communication records and delivery
  integration.
- `SmartCorePlatform` owns shared contracts, cross-module conventions and
  integration/verification tooling, not the domain records above.
- `arazgoldgalery` owns the Araz web experience and necessary transport
  adapters only. Prices, permissions and trading rules are server/domain
  responsibilities, not browser rules.

One shared PostgreSQL deployment is the target, with each owning module
responsible for its tables/schema and migrations. Other modules must not write
another module's private tables. `businessId` is the operational store boundary
and belongs on operational records and their scoped references/constraints.
`organizationId` represents Identity ownership and is not interchangeable with
`businessId`, nor presumed one-to-one. Server-side membership/permission checks
are required; PostgreSQL RLS and transaction-scoped context are defense in
depth, not a replacement for authorization. This describes the target; it does
not claim the shared database, migrations or RLS are complete in every module.

### Initial owner and current compatibility evidence

The initial owner must be provisioned by an authorized, auditable server-side
operator workflow using an already existing, verified Identity Person and the
Business owner's membership. A mobile number entered in a browser, a URL ID, or
a client-selected role is never proof of ownership. Record the operator,
Person/Business references, timestamp, request/correlation ID and result in
protected operational audit data; never place bootstrap credentials in Git.
Identity and Business remain the authorities for their existing records.
**This is the required provisioning contract, not an implemented bootstrap
workflow.** Business creation/provisioning and live browser integration remain
unimplemented.

Reviewed compatibility evidence is limited to the following:

- The existing Platform OpenAPI read operation is `GET /v1/businesses/{businessId}`.
  The Business handler requires a server-resolved session, revalidates the
  existing Identity `/me`, authorizes active membership in Business, and does
  not use client identity/role headers. Business tests exercised this slice.
- The Identity branch has the BFF and `/me` code, and its existing contract
  describes the server-side session path. A live Identity host, full browser
  cookie flow and cross-repository build were not verified.
- BusinessCapability tests exercise the current Service integration, not
  Araz Trading. Finance, Inventory, Communication, and the frontend have no
  cross-repository compatibility evidence in this baseline.
- Therefore, branch/commit pins are recorded, but a fully compatible MVP
  revision set is **not established**. In particular, the frontend has no
  commit and cannot be pinned. Do not treat this table as a release lock.

The current state differs from the target: Trading and its persistent/API
implementation, Finance/Inventory/Communication operational storage and
integration, end-to-end Identity/Business browser wiring, initial-owner
provisioning, frontend source, runtime/release validation and shared
multi-business integration tests remain future work. Their acceptance remains
with their own backlog tasks; this baseline does not claim them complete.

## P06 — Shared operation contract

The versioned, transport-neutral contract is
[`../../../contracts/araz-v1/README.md`](../../../contracts/araz-v1/README.md).
Its JSON Schema and examples define the operation envelope, verified
server-only context, exact IRR/quantity values, errors, request/operation
identifiers, and idempotency semantics. The existing Business read OpenAPI
shape is intentionally unchanged; the new envelope is for consumers and
operations adopting this contract, not a claim that the current route has been
rewritten.

## D01 — Araz owner slice follow-up (2026-12-01)

The local owner-to-store demonstration path is now implemented and exercised
without changing the original D01 baseline or its repository HEADs:

- SmartCoreBusiness provisions a store and its initial owner through its
  application/repository path. The guarded operator CLI obtains readiness from
  the existing Identity owner-eligibility endpoint; a Person ID alone is not
  sufficient. Success, invalid-Person audit, replay, payload conflict and
  existing-owner conflict have explicit behavior.
- Audit and two independent owner/store records survived a PostgreSQL test
  database restart and a repeated Business migration. Test-only records were
  removed from `smartcore_business_test` after the persistence probe; the
  Development database was not reset or cleaned.
- The previously empty `arazgoldgalery` repository now contains the Persian RTL
  mobile interface and a Chromium owner-flow acceptance. It consumes the
  existing BFF opaque cookie/CSRF flow and Business list/read endpoints. The
  browser cannot grant access by changing the URL, `businessId` or role.
- B1 live HTTP/Chromium, owner persistence, and B2 live HTTP/Chromium completed
  with PASS output; P01 status independently reported PostgreSQL active,
  Identity ready HTTP 200 and Business ready HTTP 204. Full evidence is in
  `copilot-reports/D01_ARAZ_OWNER_SLICE.txt` and
  `copilot-reports/test-results/araz-owner-test-bff-final-pass.txt`.

D01 remains **incomplete**. `arazgoldgalery` has no commit and no usable local
`origin/main`; this run made no commit. The multi-repository source revisions
therefore remain unpinned and complete compatibility is not established.
Provisioning was exercised only with isolated test data, not a real owner or
public operational endpoint. This slice does not close D01 or its dependent
P01/P02/I01 tasks, does not complete all sensitive Business operations, and
does not pass Identity's real-SMS or public-release gates. No commit, push,
publication or system shutdown was performed.

## D01 — Current revision and invitation reconciliation (2026-12-05)

This section supersedes earlier statements about the current Araz frontend HEAD
and invitation runtime verification. It records local repository snapshots only;
dirty worktrees and cross-repository test success do not establish an approved,
immutable compatible revision set.

| Repository | Branch | HEAD | Relevant distinction |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | Ahead 1, dirty; the pre-existing staged `SmartCoreIOT` deletion was preserved. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | Dirty; current app and invitation E2E are in the working tree, not established by this HEAD. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | Dirty; invitation issue/accept/revoke, introducer approval/rejection/status, migrations and current tests include working-tree changes. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | Ahead 3, dirty; proof contract, Identity issuer/verifier and BFF routes include working-tree changes. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | Ahead 1, dirty; real receiver was connected to isolated Growth test PostgreSQL, but the complete B2/G10 competing-referral assertion failed. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | Dirty; inspection found no actual transaction endpoint to gate on introducer approval. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | Dirty; used as a P01 consumer, not as the owner of invitation rules. |

The local B1 working-tree combination passed the live Araz owner and invitation
Chromium scenarios through HTTPS/BFF/Identity/Business. PostgreSQL restart
persistence and test-fixture cleanup passed. The full `test-bff` process
subsequently exited 1 in the separate B2/G10 Growth competing-referral
PostgreSQL assertion. Therefore:

- Invitation B1 is tested against current local working trees, not a released
  or commit-pinned revision set.
- The frontend HEAD now exists, but its working-tree UI/E2E files still need
  review and publication before D01 can pin them.
- Business invitation permissions for delegated active customers, newly
  registered invitee acceptance, contact-disclosure policy and a real trade
  authorization endpoint remain open.
- Growth used a real receiver and isolated PostgreSQL, not an in-memory sink;
  the failed assertion is not reported as a successful attribution delivery.
- Real SMS was not sent. Linux-only B3 recovery remains gated and was not
  bypassed on Windows.

No branch, HEAD, index or pre-existing change was reset, staged or committed by
this review. The exact candidate file groups and proposed commit order for
review are recorded in
[`ARAZ_INVITATION_ACCEPTANCE_2026-12-05.md`](../../../../../copilot-reports/ARAZ_INVITATION_ACCEPTANCE_2026-12-05.md).
The suggested order is Business producer/schema first, Identity/BFF consumer
second, Araz browser third, and Platform execution/backlog/baseline tooling last.
Mixed-purpose files require hunk-level separation; this list is not permission
to stage unrelated dirty work.

## D01 — Invitation/G10 follow-up (2026-12-05)

The branch names and HEADs above were rechecked during the follow-up and remain
the current local commit snapshots. The Identity B1 registration fixture and
Araz invitation E2E have further working-tree changes; no repository was
committed or staged by this follow-up. The staged SmartCoreIOT deletion remains
untouched.

The current dirty working trees passed the new-user Araz invitation flow and
the G10 competing-referral/expiry/outbox-recovery checks against isolated
PostgreSQL databases. The standard `test-bff` still fails before invitation/G10
continuation because SmartCoreInventory accepts a cross-Business
`OWNER_ASSIGNMENT` with HTTP 200 instead of 403. The separate invocation with
`P01_SKIP_INVENTORY_WRITE_E2E=yes` passes the invitation and G10 slices but is
not a full `test-bff` pass.

This local evidence does not establish a fixed compatible revision set. The
historical G10 attribution assertion failure was not reproduced and its root
cause remains unconfirmed. The actual BusinessCapability transaction endpoint
is still absent, real SMS was not sent, and Linux-only B3 was not bypassed.
Detailed test outcomes and the acceptance-coverage method are in
[`ARAZ_INVITATION_G10_FOLLOWUP_2026-12-05.md`](../../../../../copilot-reports/ARAZ_INVITATION_G10_FOLLOWUP_2026-12-05.md).

## D01 — pinned local revision set acceptance (2026-12-07)

This section supersedes earlier D01 statements that the Araz frontend had no
commit, that only dirty working trees had been tested, or that D01 remained
open. The manifest is the source of truth for full SHAs, candidate branches,
original repository snapshots, exact local commits, commands, results, and
intermediate failures:
[`ARAZ_D01_REVISION_SET_2026-12-07.json`](../../../../../../copilot-reports/ARAZ_D01_REVISION_SET_2026-12-07.json).

Seven dedicated local branches now pin SmartCorePlatform, arazgoldgalery,
SmartCoreIdentity, SmartCoreBusiness, SmartCoreBusinessCapability,
SmartCoreInventory and SmartCoreGrowth. Araz has a real committed frontend
revision. The tested shared path ran from these candidate checkouts, not from
the dirty original repositories. Final candidate Platform metadata was
committed precisely; the manifest records its full resulting SHA. No remote
operation or deployment was performed.

Fresh acceptance from the pinned checkouts:

- `node .\tools\p01\p01.mjs test` exited 0 on isolated PostgreSQL 18:
  Identity 323 checks, Business unit 66/66 and PostgreSQL 8/8,
  BusinessCapability unit 48/48, and LegalServices PostgreSQL integration
  passed. The command reported zero failures and zero skips.
- `node .\tools\p01\p01.mjs test-bff` exited 0 after the B2 runner was
  isolated from unrelated Business E2E configuration. Real B1/B2 Chromium,
  Growth/PostgreSQL, Inventory HTTP/PRODUCT and Araz persistence/restart
  checks passed; Inventory was not skipped.
- `npm.cmd test` in `contracts\araz-v1` passed 10/10, zero failures/skips.
- `node --test .\tests\ingress\https-ingress.test.mjs` passed 1/1 with a
  process-local PATH containing Git for Windows' OpenSSL executable.
- `node --check .\tools\p01\p01.mjs` passed.

The finalization rerun on Platform `2208a7621d75edeaa90a6bc348aeb6ea4a685430`
and Identity `db8b4d2233a32ab2ae5ecaa43aaf37b6dbd05213` first exposed a real ACL
regression: BFF migration 006 re-granted DML on Identity's protected preview
tables after Identity migration 016 had restricted them. The P01
`AuthenticationAdmissionChecks` failed, and PostgreSQL confirmed the runtime
grants. Identity commit `c0ecf82dd663fb52e2f0ba761ca2515fd3ff66be` adds BFF
migration 007 to re-apply the restrictions after migration 006 and makes BFF
readiness require version 7; Identity readiness requires migration 016. On
the corrected revision, `smartcore_identity_test` recorded BFF schema version
7 and denied runtime INSERT/UPDATE/DELETE on `preview_reviewers`,
`preview_reviewer_audit` and `schema_versions`. A first post-fix `P01 test`
then failed only the existing timing-distribution assertion in
`PasswordResetChecks` (real initiation p90 345 ms, above its 300 ms limit);
the immediate rerun passed all 323 checks with zero skips.

The finalization added two local commits after the earlier manifest capture:
Platform metadata and Identity's protected-table permission migration. The
final manifest records all resulting commits and is authoritative for the
final SHAs.

The final P01 PostgreSQL cluster used only the dedicated local data directory
and port 55461; `db-stop` stopped it and `pg_ctl status` verified it was
offline. Development databases/services and original worktrees were not
modified. The original SmartCorePlatform staged deletion of `SmartCoreIOT`
remains staged and untouched. D01 is done (5/5); D03 and P06 are also done
because their only formal blocker was D01. K01's directly accepted catalog,
immutable unit/assay and no-transfer criteria remain status-gated only by B01
(I01/P02/P03); K02 remains gated by K01; R01 remains gated by K01 and P03.
P03 remains 6/8 = 75%, with payment/delivery and shared-deployment gates open.

Next action: run D02's existing B3 recovery HTTP/Chromium acceptance on Linux.
Identity's Linux-only operator-socket guard must not be bypassed on Windows.
