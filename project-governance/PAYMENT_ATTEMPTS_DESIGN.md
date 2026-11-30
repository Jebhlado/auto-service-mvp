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


## 11. Refined technical contract — 2026-11-30

### 11.1 PayFast attempt correlation

The proposed `custom_str1` field is supported by the official PayFast checkout/ITN documentation as a pass-through string field returned in the ITN. Use the canonical lowercase UUID attempt ID, generated by the database, as its value. Include it in the checkout fields before generating the checkout signature. ITN must require it and resolve the attempt by both `id` and `payment_id`; never trust it without matching the database record.

Official reference: https://developers.payfast.co.za/docs/itn-instant-transaction-notification/

### 11.2 Revised payment_attempts columns

Use the following initial schema proposal (subject to non-production schema export and migration review):
- `id uuid primary key default gen_random_uuid()`;
- `payment_id uuid not null references public.payments(id) on delete restrict`;
- `attempt_number smallint not null`;
- `status text not null` with CHECK allowlist: `initiated`, `processing`, `succeeded`, `failed`, `cancelled`, `expired`, `manual_review`;
- `amount numeric(12,2) not null` and `currency text not null` as immutable payment snapshots;
- `payfast_payment_id text null`;
- `initiated_at timestamptz not null default now()`;
- `expires_at timestamptz not null` (exactly 30 minutes after server creation);
- `updated_at timestamptz not null default now()`;
- `completed_at timestamptz null`, `failed_at timestamptz null`;
- `metadata jsonb not null default '{}'`, restricted to allowlisted operational fields.

Add:
- UNIQUE(payment_id, attempt_number);
- unique partial index on payfast_payment_id WHERE not null;
- index(payment_id, initiated_at DESC);
- partial unique index on payment_id for statuses `initiated` and `processing` (one active attempt);
- CHECK attempt_number BETWEEN 1 AND 5;
- CHECK amount > 0 and currency = 'ZAR' for this PayFast integration.

Do not add a redundant `created_at` field; use `initiated_at` consistently. If the final implementation needs separate creation/redirect timestamps, add them only with a demonstrated operational use.

### 11.3 Lifecycle and concurrency contract

- Customer RPC `begin_payfast_payment_attempt(p_payment_id uuid)` derives the customer from `auth.uid()`; no customer ID, amount, currency, status, attempt number or PayFast transaction ID is accepted from the browser.
- Lock the parent payment row FOR UPDATE before counting attempts or creating one. This serialises concurrent begin requests for the same payment. Re-check customer ownership, booking/payment eligibility, currency, amount, existing active attempt and retry count under that lock.
- A payment can start an attempt only while parent status is `pending` or `failed`; no attempt is permitted for paid, cancelled, refunded, disputed or chargeback states.
- Create an attempt as `initiated`, snapshot amount/currency, set expires_at to now()+30 minutes, and transition parent payment to `processing` in the same transaction. Record a minimal participant-safe payment event; do not store raw ITN content in payment_events.
- Only after RPC commit may the server construct and return the PayFast checkout form. The server loads the created attempt and inserts its UUID as custom_str1 before signing.
- Maximum five attempts counts every created attempt, including attempts later marked failed, cancelled or expired. Do not delete attempts or recycle attempt numbers.
- A scheduled/ITN-triggered expiry routine locks the payment and active attempt, marks an overdue attempt expired and changes parent processing→failed only if that exact attempt is still the current active attempt. The next customer retry can then begin.
- For ITN, lock payment first and attempt second in the same order used by begin/expire RPCs to avoid deadlocks. Validate attempt ownership, attempt status, expiry, amount snapshot, currency, PayFast transaction ID and parent payment state under lock.
- A valid first COMPLETE for the current unexpired attempt marks attempt succeeded and parent payment paid atomically, writes one participant-safe event, and relies on the paid trigger for outbox enqueue.
- A duplicate COMPLETE for the same succeeded attempt and same PayFast transaction ID returns idempotent success without a second state transition/event/outbox. A different transaction ID is rejected and flagged.
- A COMPLETE for expired, failed, cancelled, or non-current older attempt marks/retains the attempt as `manual_review` (or records a separate reconciliation record if changing its terminal state would obscure history); it must not update parent payment to paid. Preserve enough evidence for support/accounting review.
- A valid non-COMPLETE notification must close only its matching attempt. It must never cancel/fail a newer active attempt.

### 11.4 Parent payment and cancellation semantics requiring owner confirmation

The current parent payment enum has terminal `cancelled` and retryable `failed` (failed→processing is allowed). Recommendation: when a customer abandons/cancels a PayFast checkout attempt, mark that attempt `cancelled` but set the parent payment to `failed`, so the customer can retry within the five-attempt cap. Reserve parent `cancelled` for an actual cancellation of the underlying payment obligation/booking, not a single gateway attempt. This is a business/workflow semantic and must be confirmed before implementation.

A PayFast ITN `CANCELLED` notification should close only the correlated attempt. If the parent still represents an active payment obligation and no newer attempt is active, parent status should become retryable `failed`; do not use parent `cancelled` for a gateway-attempt cancellation. A return_url/cancel_url browser redirect is not payment evidence and must never update payment state.

### 11.5 Atomic ITN RPC contract

Proposed service-role-only function `apply_payfast_itn` accepts only:
- `p_payment_id uuid`;
- `p_attempt_id uuid`;
- `p_payfast_payment_id text`;
- `p_outcome text` constrained to the server-normalized allowlist (COMPLETE/CANCELLED);
- `p_amount numeric(12,2)`;
- `p_payload jsonb` containing a strict server-built allowlist, not the raw request.

Inside one transaction it must:
1. Validate non-null/format/size constraints.
2. Lock payment then attempt; verify attempt belongs to payment.
3. Verify PayFast transaction ID is not bound to a different attempt/payment.
4. Compare amount and currency snapshots against payment and ITN.
5. Handle exact duplicate notifications idempotently.
6. Apply current/unexpired/older-attempt rules and the parent state transition.
7. Update attempt, payment reference/metadata and event together.
8. Return a typed outcome such as `applied`, `duplicate`, `manual_review`, or a safe rejection error.
9. Never allow a stale attempt to trigger paid status or paid outbox.
10. Use fixed search_path, fully qualified object names, revoke PUBLIC/anon/authenticated EXECUTE and grant service_role only.

Do not pass an arbitrary JSON object through to payment_events. Validate/construct the event payload inside the RPC or accept only a small allowlisted shape. Do not store customer names/email, full ITN, signature, merchant key or other unnecessary data in the event payload.

### 11.6 Existing transition_payment

Keep the existing `transition_payment` for trusted non-ITN payment lifecycle operations only if every caller is mapped. The ITN route must stop using it for PayFast completion once `apply_payfast_itn` is implemented. Do not broaden its ACL. Review whether direct service-role transition calls remain needed after migration.

### 11.7 Migration baseline decision

The current ordered migration chain contains core identity/provider/booking and admin/provider privacy migrations, but does not reconstruct the live payments/payments-events/outbox/notifications base schema. The migration README explicitly blocks adding dependent SQL until authoritative schema definitions are reconciled.

Recommended route:
1. Obtain a schema-only export from a dedicated non-production Supabase environment whose schema has been reconciled against the live project. Include extensions, enum types, tables, constraints, indexes, RLS/policies, grants, functions, triggers and relevant storage policies. Exclude production data and secrets.
2. Compare that export with all existing ordered migrations and standalone `Supabase/*.sql` artifacts; classify each object as authoritative, obsolete, duplicate or environment-specific.
3. Establish a reproducible baseline strategy for a clean disposable database. Do not mark old migrations applied or squash history on the live project without a rehearsed plan.
4. Add payment-attempt migration only after the baseline can build the exact prerequisite schema in a disposable database and a staging database has passed schema-diff checks.
5. Back up and verify restore before any production migration. Obtain explicit owner approval for the target environment and exact SQL.

### 11.8 Required verification before implementation

Still required:
- Owner confirmation of gateway-cancel semantics in section 11.4.
- Non-production schema-only export or equivalent reviewed authoritative migration source.
- Full inventory of every `payment_events` producer, including quote approval, transition RPC, ITN, refund/dispute/payout paths and any admin actions.
- Confirm actual PayFast sandbox returns `custom_str1` unchanged on ITN, and test signature generation/verification with it included.
- Map all callers of `transition_payment` and decide which remain after the atomic ITN RPC.
- Confirm attempt expiry execution mechanism and operational alert/manual-review queue.
- Reconcile outbox retry/dead-letter/cron cadence separately; do not bundle unrelated Vercel schedule changes into the payment-attempt migration.

No executable SQL, active migration, app code, production configuration or live database change is authorised or included in this proposal.


### Owner approval — individual checkout cancellation semantics (2026-11-30)

Owner approved the proposed behaviour:
- A browser redirect to PayFast cancel_url is presentation/navigation only and is not payment evidence; it must not directly mutate parent payment status.
- Keep the current attempt open until a verified gateway ITN outcome is processed or the 30-minute attempt expiry is reached.
- A verified cancellation outcome closes only the matching attempt. Parent payment remains/reverts to retryable `failed` only when that attempt is still the current attempt and no newer active attempt exists.
- Expiry processing closes the overdue attempt and makes the parent payment retryable where the payment obligation remains active.
- The actual payment/booking obligation cancellation remains a separate customer/provider/admin workflow and must not be conflated with cancelling a single PayFast checkout attempt.

This decision is approved for design; implementation still requires migration-baseline reconciliation and separate explicit approval for database changes.
