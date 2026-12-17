# ADR-0004: Invoice Numbering and Issuance Architecture

## Metadata

- **ADR Number**: ADR-0004
- **Title**: Invoice Numbering and Issuance Architecture
- **Status**: Proposed
- **Version**: 1.0
- **Date Created**: 2026-12-17
- **Author**: SmartCore Architecture Team
- **Approval Date**: TBD
- **Effective Date**: TBD
- **Decision Type**: Architectural Decision
- **Decision Level**: Level 3 — Architectural Refinement
- **Related Task**: ARAZ-15

## Decision Scope

1. Ownership of the invoice document lifecycle.
2. Ownership of invoice number generation and uniqueness.
3. Ownership of invoice issuance state.
4. Ownership of corrections, cancellations, and replacement documents.
5. Boundaries between Commerce, Billing / document management, and Finance.
6. Numbering rules for business and tenant isolation.
7. Distinction between internal sales documents and legally official invoices.

This ADR does not:

- Implement invoice issuance.
- Define tax or legal compliance rules for any jurisdiction.
- Change the SmartCore Semantic Foundation Model (SFMM).
- Change the ownership model in 057.
- Create a new repository.

---

## 1. Context and Problem Statement

The Araz MVP requires a sale to produce a customer-visible invoice. The current
documentation leaves the owner of invoice numbering, the invoice document, and
official issuance open:

- `docs/mvp/araz-v1/MVP_FINAL.txt` states that Commerce owns the sale and item
  snapshot, Finance owns the financial effect, payment, and balance, and that the
  owner of numbering, the invoice document, and official issuance is an open
  decision at the boundary of Billing and Finance.
- The platform taxonomy in `049_SmartCore_Platform_Taxonomy.md` lists
  `SmartCore Billing` as a Commerce-platform family member, alongside Commerce,
  Subscription, and Marketplace.
- `SmartCoreFinance` owns money, payment, transaction, refund, and ledger truth.
  Its README states that Finance records the financial meaning of a movement and
  that business modules must not write Finance persistence directly.
- `SmartCoreBusinessCapability` Commerce owns product, offer, cart, order, and
  sale business meaning. Its vision states that Finance owns payment truth.
- The Araz purchase-document work in `K03` is append-only, has no payment effect,
  and has no invoice number or issuance state.

No repository in the platform currently implements Billing, invoice numbering,
or invoice issuance. A search of the platform documentation and code found no
invoice-numbering implementation. The boundary must be fixed before ARAZ-16
implements issuance.

---

## 2. Review of Existing Architecture

This ADR was checked against the following repository evidence before any new
rule was proposed:

- `049_SmartCore_Platform_Taxonomy.md`: SmartCore Billing is already a named
  platform in the Commerce family. This ADR does not create a new platform; it
  assigns responsibilities to that existing platform.
- `057_SmartCore_Tenancy_and_Ownership_Model.md`: every resource belongs to an
  Organization; businessId is the operational data boundary; organizationId is the
  architectural ownership boundary. Invoice numbering follows this split.
- `058_SmartCore_Foundation_MVP.md`: Billing is explicitly excluded from the
  Foundation MVP. This ADR keeps Billing out of the foundation and assigns it to
  later capability work.
- `MVP_FINAL.txt`: numbering and official issuance are explicitly open. This ADR
  closes that open item at the architecture level.
- `SmartCoreFinance/README.md`: Finance owns monetary truth and idempotent,
  auditable state changes. Business modules must not write Finance persistence.
- `COMMERCE_CAPABILITY_VISION.md`: Commerce determines the commercial amount of
  an order or sale; Finance owns payment truth.
- `K03_PURCHASE_DOCUMENTS.md`: purchase documents are append-only, immutable
  snapshots with no payment effect. This is the model for document immutability
  used here.
- ADR-0002 and ADR-0003: lifecycle and ownership rules are Proposed, not
  Accepted. This ADR depends on them as Proposed and does not claim approval.

No conflict was found. The only open item closed by this ADR is the boundary
named in `MVP_FINAL.txt`.

---

## 3. Decision

**SmartCore Billing owns the invoice document lifecycle, invoice number
generation and uniqueness, invoice issuance state, and all correction,
cancellation, and replacement documents.**

Commerce and Finance do not number, issue, cancel, or correct invoices. They
provide inputs and consume Billing events.

A Billing document is an internal SmartCore document. It becomes a legally
official invoice only when the Billing platform marks it as officially issued
and the jurisdiction-dependent requirements for that status are met. An internal
invoice is not automatically a legally compliant tax invoice.

---

## 4. Module Ownership and Responsibilities

### 4.1 Commerce

Commerce owns:

- Product, offer, cart, order, and sale business meaning.
- The commercial amount of a sale.
- The item, quantity, price, and tax-base snapshot for a sale.
- The request to create a draft invoice from a sale or order.
- Read access to its own sale records.

Commerce does not own:

- Invoice numbers.
- Invoice issuance state.
- Invoice cancellation or correction.
- Payment or ledger truth.
- Legal or tax compliance status.

### 4.2 Billing / Document Management (SmartCore Billing)

Billing owns:

- Invoice document identity and content.
- Draft, issued, cancelled, corrected, and replaced document states.
- Invoice number allocation and uniqueness.
- Issuance action and issuance timestamp.
- Correction, cancellation, and replacement documents.
- Document versioning and historical traceability.
- Document rendering references and immutable snapshots.
- The internal status that distinguishes an internal invoice from an officially
  issued invoice.
- Audit and idempotency for document operations.

Billing does not own:

- Sale pricing policy or product catalog.
- Payment execution or payment status.
- Ledger entries or balances.
- Customer identity or organization ownership.
- Tax jurisdiction rules.

### 4.3 Finance

Finance owns:

- Monetary commitments, payments, allocations, and balances.
- Ledger entries and financial state.
- The financial effect of an issued invoice.
- Reversal or adjustment entries caused by cancellation or correction.
- Payment reconciliation.

Finance does not own:

- Invoice numbers.
- Invoice document content or rendering.
- Sale or order business meaning.
- Customer-facing document status.

### 4.4 Interaction

```text
Commerce sale / order
        ↓
Billing draft invoice (no number)
        ↓
Billing issuance (allocates number, immutable)
        ↓
Finance posts financial effect
        ↓
Customer sees issued invoice
```

Cancellation or correction:

```text
Issued invoice (immutable)
        ↓
Billing cancellation or correction document (new number)
        ↓
Finance reversal or adjustment entry
```

---

## 5. Numbering Strategy

### 5.1 Scope

- An invoice number is unique per business within its owning organization.
- The numbering scope key is `(organizationId, businessId)`.
- `businessId` is the operational boundary seen by users. `organizationId` is
  the architectural owner. Both are stored on every invoice document.
- A personal organization with no business uses its own organization as the
  numbering scope. The same rule applies; no special case is created.

### 5.2 Allocation

- A number is allocated only when a document moves from Draft to Issued.
- Draft documents receive no official invoice number.
- Each business has one monotonically increasing sequence per numbering scope.
- The sequence value is stored in a dedicated numbering table owned by Billing.
- Allocation happens inside the same transaction as the state change to Issued.
- A unique constraint on `(organizationId, businessId, invoiceNumber)` enforces
  uniqueness at the database level.
- An idempotency key prevents duplicate allocation on retry.

### 5.3 Reuse

- Issued numbers are never reused.
- Cancelled invoices keep their number.
- Corrected or replaced invoices receive a new number. The original number is
  not reused.
- Gaps in a sequence caused by cancellation or failed issuance are allowed and
  are not filled.

### 5.4 Concurrency

- Number allocation uses a transactional sequence or row-level lock on the
  numbering record for the scope.
- Concurrent issuance requests for the same business are serialized at the
  numbering record.
- A request that loses the race retries once with the same idempotency key and
  resolves to the existing result.
- The database unique constraint is the final guard against duplicates.

### 5.5 Historical Traceability

- Every invoice document stores its number, scope key, issuance timestamp, and
  the identity of the issuer.
- Draft, cancelled, corrected, and replaced documents retain links to their
  original and replacement documents.
- Numbering records are append-only audit facts. They are not deleted or
  renumbered.
- Reconciliation reports can rebuild the sequence for a business from the
  document table.

---

## 6. Document Lifecycle

```text
Draft → Issued → Cancelled
Draft → Issued → Superseded (by correction/replacement)
```

- **Draft**: editable, no number, no financial effect, visible only to
  authorized business users.
- **Issued**: immutable, numbered, has financial effect through Finance, visible
  to the customer according to authorization rules.
- **Cancelled**: immutable, keeps its number, has a cancellation document and
  reversal financial effect.
- **Superseded**: immutable, keeps its number, has a replacement document with a
  new number.

State transitions:

- Draft to Issued: allocates a number and posts the financial effect.
- Issued to Cancelled: creates a cancellation document and a reversal entry.
- Issued to Superseded: creates a correction or replacement document with a new
  number and an adjustment entry.

No transition returns a document to Draft. No issued document is edited in place.

---

## 7. Correction and Cancellation Rules

- An issued invoice is immutable. Its content, number, and snapshot never
  change.
- Cancellation does not delete or overwrite the original document. It creates a
  cancellation document that references the original.
- Correction or replacement does not edit the original. It creates a new
  document with a new number and references the original.
- The original document status becomes Cancelled or Superseded and stays
  readable for audit.
- Finance receives an event for every cancellation or correction and records the
  reversal or adjustment.
- Idempotency keys make cancellation and correction safe to retry.
- Partial failure is handled by reconciliation: Billing and Finance states are
  reconciled by document reference and idempotency key.

---

## 8. Internal Versus Official Invoices

- An internal sales document records a commercial sale. It is not automatically a
  legally compliant tax invoice.
- An officially issued invoice requires the Billing platform to mark the document
  as officially issued.
- The set of fields, approvals, numbering rules, and retention rules needed for
  legal or tax compliance depends on jurisdiction. Those requirements are not
  defined by this ADR.
- Customer-facing status distinguishes: internal document, pending official
  issuance, and officially issued.
- Requests for an official invoice collect the required customer identity data
  in the same flow, as stated in `MVP_FINAL.txt`.

---

## 9. Security and Tenant Isolation

- Every invoice document and numbering record carries `organizationId` and
  `businessId`.
- Queries and mutations are scoped to the requesting business context.
- PostgreSQL row-level security applies to Billing tables, matching the rule in
  `MVP_FINAL.txt`.
- Cross-business access is denied at the server, not only in the UI.
- Issuance, cancellation, and correction require an authorized business role.
- Audit records include actor, business context, timestamp, and idempotency key.
- Number sequences are not shared between businesses.
- Secrets and customer identity data follow the least-privilege rules in
  `MVP_FINAL.txt`.

---

## 10. Migration and Implementation Implications

- Billing is implemented as a module or package following `061`. No new
  repository is created by this ADR.
- Billing tables include: invoice document, invoice line snapshot, invoice number
  sequence, issuance record, correction and cancellation links, and audit and
  idempotency records.
- Commerce gains a draft-invoice request path. It does not gain numbering logic.
- Finance gains an invoice-issued event consumer and reversal or adjustment
  handling.
- Existing purchase documents in `K03` remain unchanged. They are not
  renumbered or converted.
- Araz UI shows invoice status and requests official issuance. It does not
  allocate numbers.
- Tests must cover: uniqueness, concurrency, retry, immutability, cancellation,
  correction, and tenant isolation.

---

## 11. Dependencies and Prerequisites

This ADR is a prerequisite for:

- **ARAZ-16 (invoice issuance implementation)**: requires Billing module
  scaffolding, numbering table, idempotency infrastructure, Commerce sale
  snapshot, and Finance event consumer.
- **ARAZ-17 (corrections and cancellations)**: requires issued-document
  immutability, correction and cancellation documents, and Finance reversal
  entries.
- **ARAZ-18 (official tax invoice)**: requires jurisdiction-dependent
  requirements, customer identity data collection, and the official-issued status
  in Billing.
- **ARAZ-20 (finance posting and reconciliation)**: requires Finance ledger
  integration with Billing events and document references.

Existing task dependencies:

- `B01` to `B04`: business and customer relationship context.
- `K01` to `K03`: product, piece, and purchase-document snapshots.
- `T03`: finalized sale agreement.
- `F02` and `F04`: financial commitments and idempotent posting.
- `P02` and `P05`: authorization and idempotency infrastructure.
- `Q01`: concurrency and recovery tests.

---

## 12. Unresolved Questions

1. Jurisdiction-dependent requirements for a legally compliant tax invoice are not
   defined. They must be supplied by a qualified source before ARAZ-18.
2. The exact fields of an official invoice are not defined by this ADR.
3. Whether Billing is implemented inside `SmartCoreBusinessCapability` or as a
   separate package is deferred to the implementation task and `061`.
4. Retention and archival periods for issued documents are not defined.
5. Whether a cancelled invoice requires a separate cancellation number series is
   not decided.
6. Multi-currency and multi-jurisdiction numbering formats are not decided.
7. ADR-0002 and ADR-0003 remain Proposed. If they are rejected or changed,
   the numbering scope and lifecycle terms here must be reviewed.

---

## 13. Acceptance Criteria for Future Implementation

- [ ] Billing module or package is created following `061`.
- [ ] Invoice document, snapshot, numbering, and audit tables are migrated.
- [ ] Draft documents have no invoice number.
- [ ] Issuance allocates a unique number per `(organizationId, businessId)`.
- [ ] Numbers are never reused, including after cancellation or correction.
- [ ] Concurrent issuance is serialized and duplicate-safe.
- [ ] Issued documents are immutable.
- [ ] Cancellation and correction create new documents and reference the
      original.
- [ ] Finance posts and reverses financial effects by document reference.
- [ ] Cross-business access is denied and tested.
- [ ] Internal and official invoice statuses are distinguished.
- [ ] Jurisdiction-dependent requirements are recorded before official issuance
      is enabled.
- [ ] All affected documents reference ADR-0004.

---

## 14. References

- `049_SmartCore_Platform_Taxonomy.md`
- `057_SmartCore_Tenancy_and_Ownership_Model.md`
- `058_SmartCore_Foundation_MVP.md`
- `060_SmartCore_Codebase_Architecture.md`
- `061_SmartCore_Repository_and_Package_Strategy.md`
- `docs/mvp/araz-v1/MVP_FINAL.txt`
- `SmartCoreFinance/README.md`
- `SmartCoreBusinessCapability/docs/COMMERCE_CAPABILITY_VISION.md`
- `SmartCoreBusinessCapability/docs/mvp/K03_PURCHASE_DOCUMENTS.md`
- `ADR-0002_Identity_Foundation_Clarifications.md`
- `ADR-0003_Organization_and_Membership_Lifecycle_Standardization.md`

---

## Change History

| Version | Status   | Description |
| ------- | -------- | ----------- |
| 1.0     | Proposed | Initial invoice numbering and issuance architecture decision. |

---

**END OF DOCUMENT**
