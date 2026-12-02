# SmartCoreGrowth: ownership and integration

Date: 2026-12-02. Status: target ownership decision; Growth implementation and
cross-repository migration have not been performed.

## Authoritative destination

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

## Next implementation slice

Start with Growth roadmap phase 1: persistent attribution and invitation evidence,
scope-aware queries, audited corrections and focused acceptance tests. Establish
public contracts with Identity/Business from their actual current code. Implement
the Platform/Business attribution separation before rewards or promotions; leave
those later phases documented until their own contracts are ready.

The presence of this document does not mark any existing MVP backlog item complete.
