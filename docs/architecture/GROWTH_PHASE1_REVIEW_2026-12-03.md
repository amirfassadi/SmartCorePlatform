# Growth phase 1: review and PostgreSQL delivery

Date: 2026-12-03 (Asia/Tehran). G10–G14 remain open.

## Changes and verification

- Business unit suite: 41/41 passed; existing PostgreSQL suite: 4/4 passed,
  including migrations 001–007. These use the dedicated P01 test database.
- Growth unit/HTTP suite: 8/8 passed. Independent PostgreSQL persistence test
  passed in a freshly provisioned cluster.
- New Business `npm run test:growth:postgres`: 2/2 PostgreSQL tests passed.
  The runner creates separate Business/Growth databases, applies migrations with
  restricted migrators, uses restricted runtime logins and stops its cluster.
  Retained test artifacts are temporary; no existing database is reset by it.
- The new flow covers two different Business introducers for the same Person,
  signed HTTP delivery, INTRODUCER_APPROVED, failure before destination commit,
  a lost response after commit, duplicate acknowledgement, persisted backoff,
  rejection/retry of acceptance before invitation creation, tenant isolation,
  unchanged timestamps and unchanged existing platform attribution/evidence.
- Platform referral issuance/acceptance is fixture evidence through the Growth
  service. It does not prove the real Identity referral flow or three-owner
  acceptance. No browser, real message delivery or transaction gate is claimed.
- Fixed the existing Growth expiry fixture to derive expiry from the same
  reference time as the expiry event; a slow database setup could previously
  make that event predate its invitation's expiry.
- Corrected the Business README's stale claim that introducer approval was absent.

## Approval lifecycle fix

Migration 006 rejected any later status update when an approval actor was already
stored. Migration 007 preserves immutable approval evidence while applying the
initial PendingApproval → Active rule only to a new approval. The fresh database
test verifies that a later suspension succeeds, the original approval timestamp
and actor remain unchanged, an approval retry cannot reactivate the suspended
relationship, and no second approval audit/outbox event is created. Attempts to
alter the approval timestamp still fail. Applied migration 006 was not rewritten.

## Identity regression limitation

API/BFF host and test harness builds succeeded with zero warnings/errors.
The full Identity regression failed twice in PasswordResetChecks after the
one-hour cooldown migration checks. Numeric diagnostics were moved ahead of the
timing assertions, preserving the existing security thresholds. The second run
recorded initiation-suppressed max 439.8922 ms (limit <300 ms), p90 286.8049 ms;
initiation-real p90 228.5459 ms, initiation-decoy p90 221.7393 ms. The machine's
scheduling/load may contribute, but the cause is not established. No fresh
313-check success is claimed. Identity changes remain unpublished pending this
failure's resolution and the outstanding browser acceptance.

## Publication scope

Business foundation/invitations/approval and the new delivery harness were
published to `codex/business-domain-validation` (initial commit `debb974`).
Growth persistence/contracts/receiver and the corrected expiry test were
published to `main` (`261d273`). Growth's ordinary Git push lacked credentials;
the connected GitHub API published the identical tree, checked against local
tree SHA `50cf7a4390c28dc13375e2757427393f22490c19`, with a non-forced update
and an expected-parent check. Local main was aligned only after the worktree was
clean and the trees matched; the original local commit remains on
`codex/local-growth-publication`.

Only this report and SMARTCORE_GROWTH.md belong to the Platform documentation
publication. The previously staged SmartCoreIOT deletion and unrelated local
changes are excluded. Other repositories' existing work has not been certified
or published as part of this Growth review. This is source publication, not a
deployment or final phase acceptance.

## Remaining work

1. Diagnose Identity reset timing without relaxing enumeration protections.
2. Add real platform-referral issuance/acceptance and connect the three owner
   stores in one repeatable acceptance flow (G10/G11).
3. Connect invitation issuance to BFF/UI and an actual Communication delivery
   adapter, then verify each product in Chromium (G12).
4. Exercise BFF approval in Chromium and identify/implement the operational
   transaction owner's gate (G13). Complete the full phase scenarios before G14.
