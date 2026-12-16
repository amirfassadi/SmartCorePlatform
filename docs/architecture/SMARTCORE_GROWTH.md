# SmartCoreGrowth: ownership and integration

Date: 2026-12-03. Status: Growth owns the target domain; the initial internal
Referral & Attribution slice and private Development/Testing integration code
now exist. End-to-end operational verification and data migration remain open.

## Authoritative destination

Progress is tracked per deliverable in Growth's `docs/ROADMAP.md` and the
[SmartCoreGrowth Notion project](https://app.notion.com/p/42b9c337afde815cb965f650f25cd36f).
After each work slice, update completed checkboxes with evidence and leave partial
or unverified deliverables open. This is a manual workflow, not an automation.

[SmartCoreGrowth](https://github.com/amirfassadi/SmartCoreGrowth) owns the future
implementation of Referral & Attribution, Rewards & Loyalty, and Promotions.
These are separately bounded components sharing a repository; deployment topology
has not been selected. They apply across service, commerce and combined Business
capabilities. Growth is not a special type of Business.

Canonical specifications live in Growth:

- [Scope and ownership](https://github.com/amirfassadi/SmartCoreGrowth/blob/main/docs/SCOPE.md)
- [Referral attribution model](https://github.com/amirfassadi/SmartCoreGrowth/blob/main/docs/REFERRAL_ATTRIBUTION.md)
- [Integration and migration](https://github.com/amirfassadi/SmartCoreGrowth/blob/main/docs/INTEGRATION.md)
- [Implementation roadmap](https://github.com/amirfassadi/SmartCoreGrowth/blob/main/docs/ROADMAP.md)
- [Boundary decision](https://github.com/amirfassadi/SmartCoreGrowth/blob/main/docs/adr/0001-growth-boundaries.md)

This Platform document records coordination responsibilities, not a duplicate
Growth domain specification. Historical capability lists describing Referral,
Loyalty and Promotion should be read with this ownership clarification.

## Required attribution separation

- A Person's original acquisition into the Platform has its own attribution.
- The same Person's introduction to each Business has separate attribution.
- A Business's own introduction to the Platform is a separate context as well.
- Referrer (Person or Business), human invitation sender and sponsoring Business
  are separate references, not interchangeable values.
- Invitation, acceptance, registration, relationship establishment and approval
  have distinct timestamps and source evidence. Missing legacy dates stay unknown.
- A new Business invitation never overwrites the original Platform referrer or
  another Business's introduction history.
- Invitation attempts and accepted attribution are separate records; accepted
  attribution corrections preserve authorized, reasoned history.
- Attribution is useful without a reward program. Invitation acceptance does not
  itself grant membership, transaction access or a reward.

## Ownership boundaries

| Repository/domain | Responsibility |
| --- | --- |
| Growth | Referral codes and attribution history, incentive qualification, nonmonetary loyalty ledger, promotion rules and redemption quotas |
| Identity | Person, authentication, verified recipient, registration and sessions |
| Business | Business, relationships, membership invitations and introducer approval policies |
| BusinessCapability | Orders/services/trades, valid conversion and refund evidence, final order amounts and operational permissions |
| Finance | Monetary accounts, credits, payments and settlement |
| Communication | Message delivery and delivery status |
| Platform | Cross-module coordination, public contract alignment and integration verification |
| Reputation (future boundary) | Reviews, stars and public trust scores; outside Growth loyalty points |

Business/Identity remain authoritative for existing invitation and introducer
records until an explicit migration is implemented. Araz's same-introducer
approval and transaction gate remain in their current owning domains; that policy
must not be imposed on Faghih's independent flow.

## Existing sources and migration

SmartCoreServiceBusiness is retained only as a legacy code/design reference. It
is not the active owner of a service-only Business model or of Growth features.
Its Referral definitions may be reused after compatibility review.

SmartCoreIOT contains initial referralCode/referredById registration code. Reuse
requires inventory, explicit identity mapping, evidence preservation, conflict
handling, repeatable import and a controlled writer cutover. Existing Business
introducer fields must also be reconciled with Growth attribution. This document
does not move data, remove fields or enable retroactive rewards.

Consumers must use public contracts, not another repository's private tables.
Growth integration must preserve tenant authorization, deduplicate source events,
handle late/conflicting events and avoid duplicate reward/payment effects.

## Current status and next implementation slice

The initial Growth slice contains a versioned PostgreSQL repository/migration,
scoped queries, audited revisions and focused acceptance tests. It now also
contains a private Development/Testing HTTP receiver using per-owner HMAC keys
and a v2 invitation-purpose contract. Identity writes a separate Growth delivery
outbox in the same Ready transaction as `PersonRegistered`; Business writes
invitation create/revoke/accept events in its invitation transactions and has a
retry worker that serializes lifecycle events per invitation. Neither producer
reads the other repository's private tables, and no distributed transaction is
claimed.

Latest verification on 2026-12-03: Business passed 41/41 unit tests and 4/4
PostgreSQL integration tests on the dedicated P01 database. The Business
integration test exercises its PostgreSQL outbox publisher over loopback HTTP
against the Growth handler, but still uses an in-memory Growth repository; it is
not Growth PostgreSQL delivery or a three-database end-to-end test. Separately,
`npm run test:growth` passed 2/2 PostgreSQL tests against independent disposable
Business and Growth databases with restricted roles. Growth `npm test` passed
8 tests and skipped its PostgreSQL test because that command had no database URL.
Identity/BFF and its test harness built. Two fresh isolated PostgreSQL Identity
regressions passed 313 checks each. New test diagnostics distinguish service
work/deadline from total response time without changing the `<300ms` assertion
or timing-distribution bounds. One fresh run had a 284ms initiation-decoy work
outlier, still below the test cap; the next run had no deadline overrun. The
historical 439.8922ms initiation-suppressed response cannot be attributed
conclusively because the old log did not separate database/service work from
scheduling. It was not reproduced in either fresh run. The prior
Identity-to-Growth Ready/outbox/retry path remains evidence for registration
without a platform referrer, not for referral preservation. Therefore a complete
three-owner-store integration is not claimed. Delivery flags remain opt-in and
public release gates remain in force.

G10 is partially verified by the fresh three-owner run below: platform
referral issuance/resolution/revocation reached the real Growth HTTP receiver,
and Identity registration, verification, Ready/outbox and delivery reached
Growth PostgreSQL. That run does not issue through the browser BFF session
route, and does not cover all expiry, revocation, invalid-token and competing
referral cases end-to-end. Therefore G10 remains open.

Business now has a private, gated `POST /v1/business/invitations` endpoint for
issuing invitations to an authenticated internal caller. It is not connected to
a BFF consumer, frontend path, or messaging delivery, so it is not a user-facing
send flow. Araz's Business owner-introducer approval, immutable audit and
transactional `INTRODUCER_APPROVED` outbox event now exist behind a private
Business route and a session/CSRF/origin-guarded, feature-gated BFF route.
PostgreSQL tests cover same-introducer authorization, self/cross-business/STAFF
and suspended-owner rejection, concurrency/retry and rollback when outbox
insertion fails. The BFF approval route was built but not exercised in Chromium;
the Growth outbox sink remains in-memory in this test. No operational
order/transaction endpoint was found in Business/BusinessCapability to enforce
the post-approval gate. Araz B03/G13 therefore remain partial, and no approval
policy is imposed on Faghih. Communication still has no executable invitation
delivery provider. No operational IoT data has been migrated and
rewards/promotions remain out of scope.

### Fresh delivery verification — 2026-12-03

The separate Business `test:growth:postgres` runner now verifies signed outbox
HTTP delivery into the real Growth PostgreSQL repository, using two independent
disposable databases and restricted roles. Both PostgreSQL tests passed. This
includes INTRODUCER_APPROVED, two different Business introducers, retry before
and after destination commit, backoff, out-of-order acceptance rejection, tenant
isolation and preservation of an existing platform-referral fixture. This
supersedes the in-memory-only delivery limitation above for this new harness.
The later three-owner verification below supersedes the earlier limitation
about real Identity referral issuance. It does not replace Chromium/BFF
approval, messaging or the operational transaction gate.

BFF/API and the Identity test harness built without warnings. The fresh Identity
regression was repeated twice on the dedicated PostgreSQL database and passed
313 checks each time. The old timing failure was not reproduced; its precise
cause remains unproven. The test-only diagnostic commit is local and not pushed;
the Identity branch also contains earlier unpushed work, so it was not published.
### Fresh three-owner verification — 2026-12-03

From `repos/SmartCoreBusiness`, `npm run test:growth` passed 3/3 tests with
PostgreSQL 18 and the workspace-local `.dotnet/dotnet.exe`. Its disposable
cluster had separate Identity, Business and Growth databases, official
migrations, restricted runtime roles, and actual loopback Identity, Business
and Growth HTTP services. The new flow exercised Growth issue/resolve/revoke,
Identity signup and OTP verification, Ready and its transactional referral
outbox, delivery retry after a lost post-commit acknowledgement, and Growth
PostgreSQL persistence after receiver restart. It then accepted two real
Business CUSTOMER invitations for the same Person in different businesses,
using two different introducers. Concurrent duplicate acceptance was
idempotent, each relationship stayed `PendingApproval`, tenant history remained
separate, and Business acceptance did not replace platform attribution.

G10 and G11 remain open: issuance was invoked as a signed service request,
not through the browser BFF; not all invalid/expired/revoked and restart cases
were run through the complete Identity flow; competing platform referrals and
the operational transaction gate remain unverified. No browser, real message
delivery, deployment, commit or push is claimed by this run.

### Fresh Araz BFF/Chromium referral verification — 2026-12-03

A separate isolated P01 B2 run then exercised platform-referral issuance,
resolve and revoke through the authenticated Araz BFF session in real
Chromium on the HTTPS origin. It completed referred registration, OTP
verification, Identity Ready/outbox delivery, and verified the attribution in
the isolated Growth PostgreSQL database. The same run verified that direct
registration creates no platform attribution, and malformed or revoked
referrals do not block Ready or create attribution. A temporary Growth
receiver outage after Identity commit recovered after receiver restart and
retry. Browser checks found no URL/browser-storage token leakage or page
JavaScript errors. Identity API/BFF/tests and the browser build succeeded;
the P01 B2 run completed successfully. It used the protected Development OTP
inbox and sent no real messages.

This supersedes only the prior statement that Araz BFF/Chromium referral
issuance had not been exercised. G10 remains open for end-to-end expiry and
competing-referral cases. G11 remains open for the outstanding three-owner
failure/restart and edge-case scenarios; the B2 browser run does not replace
the separate three-owner PostgreSQL/HTTP harness. G12–G14, real Communication
delivery, the operational transaction gate, and release approval remain open.
Only the isolated P01-managed PostgreSQL cluster was stopped; existing
Development services/data were preserved. No commit, push or deploy occurred.
