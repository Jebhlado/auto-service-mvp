# Payment baseline reconciliation — 2027-01-01

Status: evidence reconciliation complete in part; executable migration blocked pending final production evidence.

Target branch: `work/security-hardening`
Scope: production payment baseline reconstruction only. No production or staging SQL was run.

## 1. Confirmed production schema

### public.payments

Columns (24):
- id uuid NOT NULL DEFAULT gen_random_uuid()
- booking_id uuid NOT NULL
- customer_id uuid NOT NULL
- provider_id uuid NOT NULL
- currency text NOT NULL DEFAULT 'ZAR'
- amount numeric NOT NULL
- platform_fee numeric NOT NULL DEFAULT 0
- provider_amount numeric NOT NULL
- refunded_amount numeric NOT NULL DEFAULT 0
- status payment_status NOT NULL DEFAULT 'pending'
- payfast_payment_id text NULL
- payfast_reference text NULL
- initiated_at timestamptz NOT NULL DEFAULT now()
- paid_at timestamptz NULL
- failed_at timestamptz NULL
- refunded_at timestamptz NULL
- disputed_at timestamptz NULL
- chargeback_at timestamptz NULL
- last_error text NULL
- metadata jsonb NOT NULL DEFAULT '{}'::jsonb
- created_at timestamptz NOT NULL DEFAULT now()
- updated_at timestamptz NOT NULL DEFAULT now()
- platform_fee_percent numeric NULL
- fee_snapshot_source text NULL

Indexes:
- payments_booking_id_key UNIQUE (booking_id)
- payments_customer_id_idx (customer_id)
- payments_payfast_payment_id_idx (payfast_payment_id)
- payments_payfast_reference_idx (payfast_reference)
- payments_pkey UNIQUE (id)
- payments_provider_id_idx (provider_id)
- payments_status_idx (status)

Constraints:
- amount > 0
- platform_fee + provider_amount = amount (rounded to 2)
- platform_fee >= 0
- provider_amount >= 0
- refunded_amount <= amount
- refunded_amount >= 0
- booking_id -> bookings(id) ON DELETE RESTRICT
- customer_id -> profiles(id) ON DELETE RESTRICT
- provider_id -> profiles(id) ON DELETE RESTRICT
- PRIMARY KEY (id)
- UNIQUE (booking_id)

Enum public.payment_status:
pending, processing, paid, failed, cancelled, partially_refunded, refunded, disputed, chargeback, chargeback_reversed.

### public.payment_events

Columns: id uuid PK default gen_random_uuid(); payment_id uuid NOT NULL; event_type payment_event_type NOT NULL; payfast_reference text NULL; payload jsonb NOT NULL DEFAULT '{}'::jsonb; created_at timestamptz NOT NULL DEFAULT now().

Constraints: PK(id); payment_id FK payments(id) ON DELETE RESTRICT.

Indexes: created_at DESC; payment_id; event_type; PK.

Enum public.payment_event_type:
payment_created, payment_pending, payment_processing, payment_completed, payment_failed, payment_cancelled, refund_requested, refund_completed, partial_refund_completed, dispute_opened, dispute_resolved, chargeback_opened, chargeback_reversed, provider_payout_pending, provider_payout_completed, provider_payout_reversed.

RLS evidence: enabled=true, forced=false. Policy payment_events_read is PERMISSIVE SELECT to authenticated and checks the associated payment's customer_id/provider_id or is_admin(). Authenticated has SELECT only. postgres and service_role have table-level DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; service_role grants are not grantable. No triggers returned.

### public.payment_processing_outbox

Columns: id uuid NOT NULL DEFAULT gen_random_uuid(); payment_id uuid NOT NULL; event_type text NOT NULL DEFAULT 'payment_confirmed'; status text NOT NULL DEFAULT 'pending'; attempts integer NOT NULL DEFAULT 0; available_at timestamptz NOT NULL DEFAULT now(); locked_until timestamptz NULL; last_error text NULL; created_at timestamptz NOT NULL DEFAULT now(); processed_at timestamptz NULL; claim_token uuid NULL.

Constraints: PK(id); payment_id FK payments(id) ON DELETE CASCADE; status in pending/processing/processed; UNIQUE(payment_id,event_type).

Indexes: partial claim index on (available_at,created_at) where status pending/processing; partial pending index on (available_at,created_at) where status <> processed; unique payment/event; PK.

RLS evidence: enabled=true, forced=false; no policies. Table and column grants shown only for postgres and service_role, no anon/authenticated grants.

## 2. Production functions and triggers

Functions identified:
- approve_quote_and_create_payment(uuid)
- transition_payment(uuid,payment_status,text,jsonb)
- get_payfast_merchant_id_for_payment(uuid)
- snapshot_payment_fee()
- set_payment_updated_at()
- enqueue_paid_payment_outbox()
- claim_payment_processing_outbox(uuid)
- complete_payment_processing_outbox(uuid,uuid)
- retry_payment_processing_outbox(uuid,uuid,timestamptz,text)

Function ACL evidence supplied:
- approve_quote_and_create_payment: authenticated, postgres, service_role EXECUTE.
- get_payfast_merchant_id_for_payment: authenticated, postgres, service_role EXECUTE.
- claim/complete/retry outbox: postgres and service_role EXECUTE.
- transition_payment: postgres and service_role EXECUTE.
- enqueue_paid_payment_outbox and snapshot_payment_fee: postgres and service_role EXECUTE.
- set_payment_updated_at: postgres and service_role EXECUTE.
- No PUBLIC EXECUTE entries appeared in the supplied ACL output.

Payment triggers:
- AFTER UPDATE OF status, enqueue outbox only on transition to paid.
- BEFORE UPDATE, set updated_at.
- BEFORE INSERT OR UPDATE OF amount,status, snapshot fee.

Captured trigger function behaviour:
- paid transition enqueues payment_confirmed with ON CONFLICT(payment_id,event_type) DO NOTHING.
- fee snapshot preserves prior allocation on status-only update when old snapshot exists; otherwise reads platform_settings payments.platform_fee_percent defaulting to 15, clamps to 0..100, calculates amounts and labels source payment_created.
- updated_at trigger sets now().

## 3. Repository migration gap

Ordered migrations currently define core identity/provider/booking schema, platform settings, and current-user-only is_admin() hardening. They do not define the payments/payment_events/outbox baseline or payment functions/triggers.

The migration README explicitly says payment/notification dependent SQL must not enter the ordered chain until authoritative tables, enums, constraints, triggers, RPC signatures, grants and RLS are reconciled.

Legacy standalone outbox SQL files are not ordered migrations and differ from production. The older script used a 2-minute lock and lacked claim-token ownership; production uses a 10-minute lock and claim-token protection. Do not replay legacy scripts as the baseline.

## 4. Critical identity-function drift

Production currently exposes public.is_admin(uuid DEFAULT auth.uid()), SECURITY DEFINER, search_path pg_catalog,public, with EXECUTE granted to anon, authenticated, postgres and service_role. Its body ignores check_user_id and checks auth.uid().

The ordered repository migration deliberately removes the legacy arbitrary-UUID overload and defines public.is_admin() with no arguments, revoking PUBLIC/anon and granting authenticated.

This is a material production-versus-repository drift. The payment policy expressions use is_admin() with no explicit argument; on production this resolves through the default UUID parameter. The baseline must not reintroduce the legacy overload merely to imitate production. It must use the hardened no-argument helper and verify all payment policies compile against it. Do not silently drop/replace the live function as part of a payment migration.

## 5. Known code-level remediation candidates

- approve_quote_and_create_payment should explicitly reject NULL quote_status before NOT IN checks.
- Existing-payment branch should validate customer, provider, currency, fee snapshot and permitted status, not amount alone.
- snapshot_payment_fee currently clamps invalid platform fee configuration; target should reject invalid configuration instead of silently clamping.
- Checkout split must use the immutable payment fee snapshot, not current platform settings.
- Payment attempt history is absent; retries should not overwrite the parent's single PayFast transaction ID/reference.
- ITN attempt/payment/event changes should be atomic and idempotent.

These are remediation candidates and must be separated from baseline parity changes.

## 6. Blockers before executable migration

1. The supplied consolidated output did not include the payments RLS flags, despite the query being requested. Obtain relrowsecurity and relforcerowsecurity.
2. Capture the complete payments RLS policy output again to ensure there are no additional policies beyond payments_customer_read.
3. The exact full production definitions for all payment RPCs (especially approve_quote_and_create_payment and transition_payment) and all function settings/ACLs must be preserved in reviewed source before writing the baseline. Summaries alone are not sufficient to recreate executable SQL safely.
4. Reconcile production's legacy is_admin(uuid) drift with the repository's hardened is_admin() migration and confirm all payment policy dependencies.
5. Reconcile the full production column grants for payments (previous audit supplied partial evidence) and confirm table-level grants.
6. Reconstruct in a disposable/staging database only after the complete baseline and dependencies are present. Do not link CLI to production or run db push against production.

## 7. Safety decision

Do not create or apply a guessed executable baseline migration from partial definitions. A migration that appears complete but changes SECURITY DEFINER bodies, grants, RLS, or payment state semantics can break payment processing or expose payment data.

Next action: obtain the missing payments RLS flags and complete policy output, then prepare a reviewed baseline from exact production definitions. Separate intentional hardening changes into later migrations with tests.


## 8. Final payments RLS confirmation — 2027-01-01

Final production output confirms:
- `payments` RLS enabled=true.
- `payments` FORCE RLS=false.
- Exactly one policy returned: `payments_customer_read`, PERMISSIVE SELECT to authenticated, predicate `auth.uid() = customer_id OR auth.uid() = provider_id OR is_admin()`.
- No INSERT, UPDATE or DELETE policies returned.

This closes the previously outstanding payments RLS flag/policy check. It does not close exact function-source capture or complete payments table/column grant reconciliation.

## 9. Migration preparation gate

Do not write a purported authoritative executable baseline until exact complete source definitions are available for every production function to be recreated and exact table/column grants are reconciled. Function summaries are not an adequate source for reconstructing SECURITY DEFINER SQL. Preserve the repository's hardened no-argument `is_admin()`; do not reintroduce production's legacy `is_admin(uuid)` overload. The baseline must be tested from a clean disposable database before staging application.
