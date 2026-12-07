# Araz v1 shared operation contract

Status: versioned contract definition, not an implementation or release approval.
Source of product rules: `docs/mvp/araz-v1/MVP_FINAL.txt` v1.0.

## Files and compatibility

- `operation-v1.schema.json` is the Draft 2020-12 JSON Schema for the common
  envelope and its shared identifiers, server context, precise values and errors.
- `examples/` contains valid web/future-adapter request examples, a success and
  error response, and an intentionally invalid request.
- `openapi.yaml` remains the existing internal Business read endpoint contract.
  Its response is `{ "business": ... }`, not the common operation envelope.
  That wire shape is unchanged for compatibility; the common envelope applies
  to operations when their owning module adopts it. The route remains behind
  the existing server-side BFF/session boundary.
- `business-access-v1.json` is existing Business-access metadata, not a JSON
  Schema and not a substitute for an endpoint implementation. Its
  `BusinessCreate.trustedContext` and `initialOwnerProvisioning` fields make
  explicit that the browser cannot nominate an owner or supply authority.

No Trade/Finance/Inventory/Communication API or browser page is claimed to
exist because an example or schema is present. A consumer must implement and
test its operation in the owning repository.

## Envelope and versioning

`contractVersion` is `1.0`; `operationId` is a stable, lowercase dotted name,
not a per-request ID. `requestId` is a UUID correlation ID generated for every
request and echoed in either success or error output. A durable mutation also
returns its server-assigned `operationInstanceId`. Versioned HTTP endpoints use
`/v1`; additive, backward-compatible fields may be introduced within v1.
Changes that invalidate existing requests or responses require a new major
contract/API version.

The envelope's `businessId` selects an operational scope only. It never grants
access. The server authenticates through the existing SmartCoreIdentity session,
then asks SmartCoreBusiness to verify active membership, role and permission
for that Business on every operation. `personId`, roles, `organizationId` and
verified context must not be accepted as browser authority. Each operation's
input schema must be closed and must not accept caller-supplied identity or
authorization context.

`VerifiedBusinessContext` is an internal server value: Identity establishes the
authenticated Person/session; Business establishes the membership and
operation-specific role. It binds `personId` and `businessId`; `organizationId`
is optional ownership context and never replaces `businessId` or implies a
one-to-one mapping. A missing/invalid session is `401 UNAUTHORIZED`; a valid
Person without the required Business permission is `403 FORBIDDEN`; a resource
that is absent or intentionally hidden is `404 NOT_FOUND`.

## Exact values and time

- Monetary amounts are decimal-free strings of integer IRR (`amountIrr`), never
  binary floating-point JSON numbers. The v1 MVP settles in IRR; the value must
  be a multiple of 10 IRR because the final amount is rounded half-up to a whole
  Toman. `currency` is therefore `IRR`; one Toman is exactly 10 IRR. The `USD`,
  `EUR` and `AED` banknotes in the MVP are inventory items, not implicit FX
  conversion currencies. Any later settlement currency needs an explicit
  versioned decision and conversion contract.
- Weight quantities use decimal strings in grams, with at most six fractional
  digits. The default input step is 0.001 g; the owning item may declare a
  different step and the server rejects an invalid step rather than silently
  rounding. Quantities and unit prices must be positive. Piece and banknote
  counts are positive integer strings.
- Unit prices carry an explicit basis (`perUnit`) as well as IRR. A rate and a
  quantity do not imply a currency conversion.
- Timestamps use RFC 3339 `date-time`, including an offset. Server-authored
  timestamps should be UTC (`Z`); the server clock, not a browser countdown,
  decides expiry or acceptance.

The example's Trading command is illustrative only; it is not an implemented
Trading endpoint. Its detailed input schema demonstrates how an owning module
binds its payload to the shared envelope and precise-value definitions.

## Request tracking and idempotency

`requestId` correlates the request and its response/error. A server handling an
invalid envelope must still create a request ID for its error. State-changing
HTTP operations require an `Idempotency-Key` header matching the schema's
character/length rule. The server scopes the key by authenticated actor,
authorized `businessId` and operation; the same key and same canonical request
must not apply a second effect and should return the stored outcome. Reuse with
different request content returns `409 IDEMPOTENCY_CONFLICT`. Read operations
do not require an idempotency key. Retention and transactional persistence are
implementation responsibilities and must be specified by each operation before
it is exposed; this contract does not claim that P05's infrastructure exists.

## Errors and invalid input

Errors use the same `contractVersion` and `requestId` as the operation contract.
HTTP status is authoritative; `error.code` is stable machine-readable meaning.
Validation details may identify a field/path and rule but must not echo secrets,
tokens or authorization claims. Malformed input is rejected with
`400 INVALID_REQUEST`; unauthorized or forbidden input never succeeds with a
fallback identity/context. Internal diagnostics are logged server-side and are
not returned to the caller.

The common status mapping is `INVALID_REQUEST` 400, `UNAUTHORIZED` 401,
`FORBIDDEN` 403, `NOT_FOUND` 404, `METHOD_NOT_ALLOWED` 405, `CONFLICT` and
`IDEMPOTENCY_CONFLICT` 409, `RATE_LIMITED` 429,
`TEMPORARILY_UNAVAILABLE` 503, and `INTERNAL_ERROR` 500.

## Channel independence

The web adapter serializes the operation request and maps it to the versioned
HTTP endpoint. A future Telegram/aiogram adapter must map its user action to the
same operation ID, input schema and server-side authorization flow; it must not
change the domain command or trust Telegram user IDs as SmartCore identity.
Telegram `file_id` is transport-specific and is never part of a domain
operation; a future attachment operation must use a Platform-issued opaque
attachment reference. Examples intentionally contain neither a channel field
nor a Telegram file ID. Adapters preserve request/idempotency semantics and do
not own price, permission or financial rules.

## Validation

The `Timestamp` definition uses the JSON Schema `date-time` format. Validation
must load `ajv-formats`; JSON Schema format annotations alone do not guarantee
that a validator checks the format. This project pins the Ajv and `ajv-formats`
versions in `package.json` and `package-lock.json`.

From `contracts/araz-v1`, run:

```powershell
npm ci
npm test
```

`npm test` checks the actual calendar validity (including leap years), the
required time-zone offset, the valid request/response/error examples, and
rejection of the existing invalid request. The common schemas specify
contracts only: runtime authorization, persistence, RLS, idempotency, Trading
behavior and end-to-end adapters remain the responsibility of their owning MVP
tasks.
