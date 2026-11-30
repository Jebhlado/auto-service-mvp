# PayFast Payment Attempts — Design Proposal

**Status:** Proposed; not applied  
**Date:** 2026-11-30  
**Target branch:** `work/security-hardening`  
**Scope:** Safe retry and atomic PayFast ITN processing

## 1. Problem confirmed from current source and live database

The current system stores one PayFast transaction ID on `public.payments`, while one payment can have multiple checkout attempts. The checkout function only accepts `pending`, even though the database payment state machine permits `failed → processing`.

The current ITN route also updates `payments.payfast_payment_id`, `payfast_reference` and `metadata` before calling `transition_payment`. If the subsequent transition fails, the payment row can contain transaction metadata that was not committed with the corresponding payment state and event.

The live `transition_payment` function:
- locks the payment row with `FOR UPDATE`;
- enforces the payment state machine;
- updates payment status and `payfast_reference`;
- records a row in `payment_events`;
- does not update `payments.payfast_payment_id`;
- accepts failed → processing.

## 2. Recommended data model

Add `public.payment_attempts` as an immutable-history-oriented child table.

Proposed columns:
- `id uuid primary key` — server-generated attempt ID;
- `payment_id uuid not null references public.payments(id) on delete restrict`;
- `attempt_number integer not null`;
- `status text not null` — `initiated`, `processing`, `paid`, `failed`, `cancelled`, `expired`;
- `amount numeric not null` and `currency text not null` — snapshot of the payment amount/currency at attempt creation;
- `payfast_payment_id text null` — PayFast's `pf_payment_id`, unique when present;
- `initiated_at timestamptz not null`, `updated_at timestamptz not null`;
- `completed_at timestamptz null`, `failed_at timestamptz null`;
- `metadata jsonb not null default '{}'` — restricted operational metadata, never credentials or unnecessary personal data.

Constraints/indexes:
- unique (`payment_id, attempt_number`);
- unique partial index on non-null `payfast_payment_id`;
- index (`payment_id, created_at desc`);
- one active attempt per payment, using a partial unique index for active statuses, after the exact lifecycle and stale-attempt policy are finalised.

Use RLS enabled, no direct anon/authenticated table privileges, and service-role-only backend access. Customer access is through authenticated RPCs that verify `auth.uid() = payments.customer_id`; the browser never supplies amount, currency, merchant ID, or PayFast transaction ID as trusted values.

## 3. Checkout flow

1. Customer requests checkout for a payment.
2. A security-definer RPC locks the payment row, verifies the authenticated customer owns it, verifies it is payable (`pending` or `failed`), snapshots amount/currency, creates a new attempt ID and increments attempt number.
3. The same database transaction moves the payment into `processing` using the approved state machine and records an event linked to the attempt. The exact `payment_events` columns and enum values must be verified before writing SQL.
4. Server-side checkout builds PayFast fields using the payment ID as `m_payment_id` and the attempt UUID in a PayFast custom field (proposed `custom_str1`). The field is included before signature generation, so it is covered by the signature.
5. No attempt is created or returned to the browser unless the database transaction succeeds.

## 4. ITN flow

1. Validate source IP, merchant, signature, PayFast server validation, body shape, amount and ZAR currency as currently implemented.
2. Require the signed attempt identifier from the ITN custom field.
3. Call one service-role-only RPC with payment ID, attempt ID, PayFast transaction ID, normalized status, amount and restricted payload.
4. The RPC locks the attempt and payment rows; verifies the attempt belongs to that payment, is eligible, matches amount/currency, and is not bound to a different PayFast transaction ID.
5. The RPC atomically updates attempt status/reference, payment state/reference/metadata, and payment event. A transition to `paid` fires the existing paid-outbox trigger in the same transaction.
6. Duplicate ITNs for the same attempt and transaction are idempotent. A different transaction ID, stale attempt, terminal attempt, or mismatched amount is rejected and logged.
7. A late ITN for an expired/failed older attempt cannot mark the parent payment paid after a newer attempt has been opened. The policy for late genuine payment (manual reconciliation/refund) must be explicit.

## 5. Attempt expiry and retry policy

Do not silently overwrite old attempt references. A retry must preserve the old attempt row.

Before a new attempt can start:
- prior active attempt must be terminal or explicitly expired;
- expiration should use a defined time window and a server-side operation;
- an expired attempt's later ITN must not auto-complete the parent payment;
- repeated retries must be rate-limited and capped to reduce abuse and PayFast merchant noise.

**Owner-approved policy (2026-11-30):** one active attempt per payment; 30-minute attempt lifetime; maximum five attempts per payment; late success for an expired/older attempt is flagged for manual reconciliation and must not automatically mark the parent payment paid. After five attempts, block further customer checkout attempts and route the case to support/manual recovery.

## 6. RPC and privilege boundaries

Proposed functions:
- customer-executable `begin_payfast_payment_attempt(payment_id)`: derives customer identity from `auth.uid()`, checks ownership and eligibility, creates attempt and starts processing atomically;
- service-role-only `apply_payfast_itn(...)`: validates attempt/payment relationship and atomically applies ITN outcome;
- service-role-only `expire_stale_payment_attempts(...)`: expires attempts according to approved timeout policy.

All security-definer functions must set a fixed safe `search_path`, revoke execute from `PUBLIC` and `anon`, grant only the required role, validate all arguments, and avoid trusting caller-supplied ownership, amounts or status.

Do not broaden the existing `transition_payment` grant. It is currently executable only by `postgres` and `service_role`.

## 7. Required schema verification before executable migration

The live schema must be reconciled for:
- full `payment_events` columns, constraints, event enum values, RLS and grants;
- full `payments` constraints, grants, RLS, triggers and existing unique indexes;
- exact PayFast fields accepted/returned for the custom attempt ID;
- whether any payment-attempt or transaction-correlation object already exists;
- current payment/ITN metadata shape and consumers;
- transaction behavior and error handling in the current ITN route.

The repository migration README explicitly states the payment base schema is not yet reconstructed in the ordered migration chain. Therefore this proposal must not be added to the active migration chain or applied until the authoritative live schema has been reconciled and a safe baseline/deployment strategy is agreed.

## 8. Testing required before release

- customer can create an attempt only for their own pending/failed payment;
- provider/other customer cannot create an attempt;
- concurrent attempt requests cannot create multiple active attempts;
- attempt snapshots amount/currency from database, not client input;
- signed custom attempt ID survives checkout and is validated on ITN;
- duplicate ITN is idempotent;
- stale attempt cannot mark payment paid;
- mismatched PayFast transaction ID is rejected;
- failed attempt can be retried without overwriting history;
- atomic rollback leaves no partial payment reference/metadata/event;
- paid transition enqueues exactly one outbox event;
- outbox only progresses bookings for paid ZAR payments;
- amount mismatch, wrong currency, invalid signature, invalid source and invalid attempt are rejected.

## 9. South African privacy and operational notes

Store only payment references and operational metadata needed for reconciliation. Do not store full ITN payloads indefinitely if they contain unnecessary personal information. Document retention periods, access logging and processor responsibilities under POPIA. Payment and accounting records must follow the applicable statutory retention rules; do not apply one blanket retention period to every attempt field.

## 10. Approval required

This is a design proposal, not executable SQL. Owner-approved policy decisions:
- 30-minute attempt expiry;
- maximum five attempts per payment;
- late success for expired/older attempts requires manual reconciliation.

Still requiring technical verification/approval:
- final PayFast custom field choice;
- exact stale-attempt expiry implementation and concurrency semantics;
- migration deployment approach, given the incomplete repository payment-schema baseline.

No live database or Vercel configuration has been changed.
