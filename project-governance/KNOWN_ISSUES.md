# AutoCare Connect — Known Issues and Verification Risks

Last consolidated: 2026-11-22

This file records issues and risks previously observed or reported. A finding is not necessarily a confirmed exploitable vulnerability. Re-check the current branch and live environment before remediation.

## 1. Critical database/security reconciliation

### K-001 — Booking table permissions and broad updates
Prior live Supabase review found authenticated users had broad SELECT/INSERT/UPDATE grants on bookings, including sensitive columns such as status, quote and timestamps. RLS policies included customer/provider/admin ownership rules, but broad column privileges and update paths require careful review.

**Required:** restrict writes to the minimum columns and permitted transitions; enforce server-side ownership/role checks; test direct PostgREST attempts for customers/providers/admins. Do not rely on UI restrictions.

### K-002 — Live schema and migration mismatch
Prior review found live RLS policies/grants differ from migration definitions; several local migrations were absent from the remote migration history. Standalone SQL files also exist outside the ordered migration chain.

**Required:** produce a read-only schema inventory; reconcile tables, columns, grants, RLS, policies, triggers, functions, indexes, constraints and migration history. Never blindly push/repair migrations or apply SQL to production.

### K-003 — Provider public visibility and activation state
A prior live provider profile SELECT policy allowed approved rows without checking `is_active`, while a public directory view filtered approved and active providers. This creates inconsistent access paths.

**Required:** define intended public/private data contract and ensure table grants, policies, view and application queries agree. Test anonymous and authenticated direct API access.

### K-004 — Missing/inconsistent triggers
Prior trigger inventory showed only `platform_settings_set_updated_at` and `provider_payment_accounts_set_updated_at`; expected role/provider guard triggers from migrations were not present in that inventory.

**Required:** compare live trigger/function inventory with application assumptions and intended migrations; test role escalation and provider approval tampering.

### K-005 — `is_admin(uuid)` overload
Prior live database had a SECURITY DEFINER `is_admin(uuid)` with fixed search path that ignored the supplied argument and checked `auth.uid()`; the migration expected a no-argument version and dropped the UUID overload.

**Required:** reconcile function signatures, execute grants, all policy call sites and safe semantics. Avoid arbitrary-user privilege probing. Test with anon/customer/provider/admin.

### K-006 — Provider profile field exposure
Prior review found a public directory view intended to expose safe fields and a `get_my_provider_profile()` SECURITY DEFINER function returning the caller's own profile. Column-level grants restricted sensitive contact/approval columns, but verify all views, functions, joins, server actions and API paths consistently.

**Required:** no public access to provider private contact/verification/approval metadata; public data only from an explicit allowlist.

## 2. Application authorization and workflow risks

### K-007 — Legacy and active booking actions
Prior code review identified multiple booking creation paths, including a legacy `app/provider/actions.ts` action and an active `app/providers/[providerId]/actions.ts` action. Verify whether legacy path remains callable and remove/secure dead or duplicate paths only after usage proof.

### K-008 — Privileged server actions
Customer/provider/admin actions use privileged server-side Supabase access for some operations. Each must authenticate, check role and ownership, validate input and constrain state transitions before using admin client.

### K-009 — Cancel booking API
Prior review of `app/api/cancel-booking/route.ts` noted admin client use, booking/customer/status lookup and update. Recheck authorization, UUID/input validation, notification failure isolation, and whether platform settings are fetched before authentication unnecessarily.

### K-010 — Booking/quote/review actions
Prior review identified admin-client use in customer quote/review/completion actions. Verify booking ownership, participant role, valid status, quote amount, duplicate reviews and notification isolation. Check review revalidation path consistency.

### K-011 — Upload validation
Active booking action previously accepted a MIME allowlist and 10MB limit and used UUID filenames. MIME alone is not proof of file content.

**Required:** validate magic bytes/signatures, actual size, type, quarantine/scan, storage policy, ownership and safe retrieval. Test malicious and malformed files.

### K-012 — Booking state transitions
Application and database status sets may differ. Code paths have used states including pending, confirmed, rejected, in_progress, completed, closed and cancelled.

**Required:** document one canonical state machine, enforce transitions in DB/server, test concurrency and ensure no client can directly set privileged statuses.

## 3. PayFast and payment outbox

### K-013 — RPC parity
Verify `transition_payment` and claim/complete/retry payment-outbox RPC names, parameters, return types, permissions, idempotency and lease semantics match the live database and `lib/payment-outbox.ts`.

### K-014 — PayFast ITN
Existing endpoint includes signature/merchant/amount/server validation and IP allowlist according to prior review. Recheck current code and test:
- invalid signature;
- wrong merchant;
- amount mismatch;
- duplicate/replayed ITN;
- out-of-order ITN;
- server validation failure;
- untrusted proxy/X-Forwarded-For handling;
- concurrent notifications;
- transient database/notification failure.

Do not assume the first X-Forwarded-For value is trustworthy without validating the hosting proxy chain and PayFast IP source.

### K-015 — Outbox retry/recovery
Prior endpoint `/api/cron/payment-outbox` uses Node runtime, CRON_SECRET, batch size 25 and maxDuration 60; `vercel.json` previously scheduled it daily at 03:00 UTC. Recheck live code, Vercel plan limits and environment config.

**Required:** alert on failed runs, growing outbox age, retry thresholds and stale claims; define maximum retries/dead-letter/manual review; test email-send/claim-completion failure windows.

### K-016 — Refunds, chargebacks and reconciliation
Final refund/reversal/chargeback policy and complete state-machine handling remain outstanding. Accountant/legal review required.

## 4. Deployment/build issue

### K-017 — Vercel deployment failures
Prior record: nine failed Production deployments on `work/security-hardening`. Earliest investigated failure showed TypeScript error in `app/customer/page.tsx` around `let customerBookings = []` due implicit any. The user noted the same line appeared in a successful deployment, so that alone did not explain all failures.

**Outstanding evidence:** exact Vercel build logs for commit `e2eeb9e` and source around customerBookings from that commit. Do not assume the root cause was resolved.

### K-018 — Unverified local type fix
A local change was reported to type `customerBookings` explicitly and cast `data ?? []` to `CustomerBooking[]`; no verified build result is recorded here.

### K-019 — Generated build metadata
`tsconfig.tsbuildinfo` was modified in the prior local tree. Treat as generated build metadata; do not include or overwrite casually.

## 5. Migration and local workspace safety

- Prior working branch: `work/security-hardening`; recheck before operations.
- Prior local modified files included:
  - `app/api/cancel-booking/route.ts`
  - `app/customer/actions.ts`
  - `app/customer/page.tsx`
  - `app/provider/[id]/page.tsx`
  - `app/provider/actions.ts`
  - `supabase/migrations/20261117090000_provider_public_data_privacy.sql`
  - `tsconfig.tsbuildinfo`
- Prior stash contained `tsconfig.tsbuildinfo` and untracked SQL snippets:
  - `Supabase/snippets/Untitled query 692.sql`
  - `Supabase/snippets/Untitled query 692.sql.backup`

This is a historical snapshot. Inspect current Git status and stash list before touching local files. Never drop/overwrite the stash or apply SQL without explicit approval.

## 6. Production and legal readiness gaps

- Production database schema/migration baseline not yet evidenced as reproducible.
- Full role/RLS direct API security regression suite not yet evidenced.
- PayFast/outbox end-to-end sandbox and recovery evidence not yet complete.
- Independent security assessment and retesting not yet signed off.
- Monitoring, error tracking, structured logs and actionable alerts need evidence.
- Backup restoration drills need evidence.
- Account deletion and data export need implementation/testing evidence.
- Mobile, accessibility and Lighthouse/performance reviews need evidence.
- POPIA/PAIA applicability, Information Officer obligations, privacy notices, retention, processor terms and cross-border handling require professional review.
- Provider Agreement, Customer Protection/Warranty Policy, refund/dispute policy and provider verification standards require completion and review.
- Company registration, IP assignment, trademark/domain checks, business banking and PayFast merchant onboarding remain outstanding at last recorded update.
- Support Centre and business continuity/disaster recovery require implementation and exercise evidence.
- Footer and final brand review remain outstanding.
- Cloudflare R2 archive choice, costs, data location and POPIA implications require verification.
- WhatsApp critical/high alert vendor and costs require research.

## 7. Immediate audit order

1. Confirm current Git branch/status and protect uncommitted/stashed work.
2. Confirm exact deployed commit and Vercel environment.
3. Read-only Supabase schema/grant/RLS/function/trigger inventory.
4. Reconcile booking and profile authorization, direct PostgREST negative tests.
5. Audit every sensitive server action/API route and remove unsafe legacy paths only with evidence.
6. Reconcile PayFast transition/outbox RPCs and test sandbox idempotency/recovery.
7. Run authorised staging penetration tests and record findings/remediation/retest.
8. Build reproducible migration baseline and tests before any production change.
9. Complete production/legal/business launch gates in FEATURE_STATUS.md.

## 8. New audit evidence — 2026-11-30

### K-020 — Broad authenticated booking write privileges confirmed

Owner supplied live privilege output showing the `authenticated` role has table-level INSERT, SELECT and UPDATE on `public.bookings`, and column-level INSERT/SELECT/UPDATE on all listed booking columns, including ownership IDs, status, quote fields, payment-adjacent timestamps, completion timestamps, notes and attachment metadata. No authenticated DELETE grant appeared in the supplied output.

The live RLS policies include customer/provider row ownership checks and an admin condition. The INSERT policy checks customer ownership or admin. These policies do not by themselves restrict which columns an authorised caller can attempt to modify. A forged value may still be rejected by a constraint, trigger, function or other control; exploitability of each field remains to be tested.

**Risk:** High priority excessive database write surface. Do not claim a confirmed privilege-escalation exploit until controlled negative tests establish what actually succeeds.

**Required:** inspect live constraints, triggers, defaults, function dependencies and all write paths; define field ownership and valid state transitions; test customer/provider/admin direct PostgREST requests in staging; design least-privilege database write operations.

### K-021 — Booking write paths require a unified database boundary

Code reviewed on `work/security-hardening` contains direct booking writes in:
- `app/providers/[providerId]/actions.ts` — active-looking customer booking creation path;
- `app/provider/actions.ts` — duplicate/legacy-looking booking creation action and provider status/quote/completion actions;
- `app/customer/actions.ts` — quote rejection and customer completion confirmation;
- `app/api/cancel-booking/route.ts` — customer cancellation;
- `app/admin/actions.ts` — admin booking transitions;
- `lib/payment-outbox.ts` — privileged payment-driven transition to in-progress.

The exact call graph and deployment usage must be verified. The admin workflows must be preserved in any permission redesign. The payment outbox is a privileged system path and must remain separate from ordinary user writes.

### K-022 — Booking constraints/triggers/defaults still pending

A read-only query was requested for live booking constraints, triggers and column defaults. Results have not yet been supplied in this audit. Do not draft a production migration until those results and relevant RPC/function definitions are reviewed.

### K-023 — Three-priority remediation sequence

Owner agreed to proceed in this order:
1. Booking security.
2. PayFast hardening.
3. Payment outbox integrity.

This is the agreed work sequence, not evidence that any remediation is complete.

### K-024 — Live booking column inventory received

Owner supplied the live `information_schema.columns` output for `public.bookings` on 2026-11-30. It confirms the following groups:

- Identity/ownership: `id`, `customer_id`, `provider_id`.
- Customer booking inputs: `appointment_date`, `issue_description`, `attachment_url`, `service_preference`.
- Workflow: `status`, `created_at`, `completed_at`, `customer_confirmed_at`.
- Provider/quote data: `provider_notes`, `quote_labour`, `quote_parts`, `quote_total`, `quote_notes`, `quote_status`, `quote_sent_at`, `quote_approved_at`, `quote_currency`, `quote_service_price`, `quote_callout_fee`, `quote_estimated_time`, `quote_warranty`.

Defaults reported: `id = gen_random_uuid()`, `status = 'pending'`, `created_at = now()`, `quote_status = 'pending'`, `quote_currency = 'ZAR'`, and `quote_callout_fee = 0`. All other listed columns have no default. The output showed all listed columns as NOT NULL except the optional detail, quote and workflow timestamp fields.

**Important evidence gap:** this output did not include the requested `pg_constraint` or `information_schema.triggers` results. It therefore does not establish status/quote CHECK constraints, foreign keys, uniqueness, trigger enforcement or timestamp protections. Keep migration design blocked until those are inspected.

### K-025 — Booking status CHECK constraint confirmed

Owner supplied the live `pg_constraint` output for `public.bookings` on 2026-11-30. The table has:
- CHECK constraint `bookings_status_check`, allowing exactly `pending`, `confirmed`, `in_progress`, `completed`, `closed`, `rejected`, `cancelled`.
- Foreign key `customer_id → profiles(id)` with `ON DELETE CASCADE`.
- Foreign key `provider_id → provider_profiles(user_id)` with `ON DELETE CASCADE`.
- Primary key on `id`.

This CHECK constraint validates membership in the status list only. It does not enforce who may transition a booking, which transition is valid from its current state, or whether associated timestamps/quote fields are consistent. No quote-status CHECK constraint appeared in the supplied result. Trigger output is still outstanding.

### K-026 — No booking triggers returned by live trigger inventory

Owner ran the `information_schema.triggers` query for `public.bookings` on 2026-11-30; Supabase returned “Success. No rows returned”.

This establishes that the query found no triggers visible through that information-schema view for the bookings table. It does not rule out enforcement through constraints, RPC functions, rules, or application logic. The absence of triggers means we must not assume automatic booking timestamp maintenance, transition auditing or field-protection triggers exist.

**Required:** inspect relevant RPC definitions and all booking write paths; determine whether timestamps/audit history are handled elsewhere. Do not add triggers by assumption before mapping current behaviour.

### K-027 — Quote approval RPC reviewed; hardening gaps identified

Owner supplied the live definition of `public.approve_quote_and_create_payment(p_booking_id uuid)` on 2026-11-30.

**Positive controls observed in the supplied function:**
- `SECURITY DEFINER` with an explicit `search_path = public`.
- Requires non-null `auth.uid()`.
- Selects the booking by both booking ID and `customer_id = auth.uid()`, with `FOR UPDATE`.
- Requires booking status `confirmed`.
- Requires quote status to be `quote_sent` or `quote_approved`.
- Requires a positive `quote_total`.
- Calculates platform fee/provider amount server-side and checks configured fee percentage is between 0 and 100.
- Locks an existing payment row and rejects an amount mismatch rather than silently changing the amount.
- Creates a payment and `payment_created` event when none exists.
- Marks a sent quote approved and timestamps it; does not start the job before payment confirmation.

**Gaps requiring verification/remediation design:**
1. The quote-status test uses `NOT IN` without an explicit NULL guard. In PL/pgSQL, a NULL condition is not true, so a NULL `quote_status` can bypass this rejection check. Use an explicit allowlist predicate that rejects NULL (for example, `IS DISTINCT FROM` checks or a positive allowlist condition).
2. Existing payment reuse checks only `amount`. It does not visibly compare currency, customer, provider, platform fee, provider amount, quote version or payment status. Determine the intended retry/requote policy and validate all immutable payment identity/amount fields before reusing it.
3. The function accepts `quote_approved` as a repeat-call state. This can support idempotent retries, but must be paired with a unique payment-per-booking guarantee and a clear rule preventing a changed quote from being silently treated as the already-approved quote.
4. Fee configuration is cast from JSON text to numeric. Malformed configuration raises an exception; confirm this is acceptable and operationally monitored. The function permits 0% and 100%, while the owner-approved commercial baseline is 15%; decide whether admin-configured deviations are intentionally allowed and audited.
5. The function returns the full `payments` row. Confirm its EXECUTE grants and ensure the caller is entitled to every returned column; consider returning a restricted result if payment rows contain internal fields.
6. Review the function owner, EXECUTE grants, table privileges under SECURITY DEFINER, payment uniqueness/constraints, and any triggers/functions invoked by payment inserts. The supplied definition alone does not prove these surrounding controls.

**Status:** source definition reviewed; no function changed and no SQL applied. Treat this as a focused hardening item, not proof that the RPC is exploitable in production.

### K-028 — Live payments column inventory received

Owner supplied the live `information_schema.columns` output for `public.payments` on 2026-11-30. Confirmed columns include booking/customer/provider IDs; currency; amount, platform fee, provider amount and refunded amount; payment status enum; PayFast identifiers; lifecycle timestamps; error text; metadata; and fee snapshot fields (`platform_fee_percent`, `fee_snapshot_source`).

Reported defaults include generated UUID, ZAR currency, zero platform fee/refunded amount, pending payment status, current timestamps and empty JSON metadata. The supplied output shows `booking_id`, customer/provider IDs, currency, amounts, status, initiated/created/updated timestamps and metadata as NOT NULL; PayFast identifiers and lifecycle timestamps are nullable.

**Evidence limitation:** this is only the column inventory. It does not establish a UNIQUE constraint/index on `booking_id`, foreign keys, amount checks, status enum values, table grants/RLS, or function owner/EXECUTE ACL. The owner has not yet supplied the first two requested query results. Do not assume one payment per booking is database-enforced.

### K-029 — Payment uniqueness, monetary constraints and quote RPC ACL verified

Owner supplied live results on 2026-11-30.

**Payment table constraints confirmed:**
- `payments_booking_id_key`: UNIQUE (`booking_id`) — database-enforced one-payment-row-per-booking.
- `payments_amount_positive`: amount must be greater than zero.
- `payments_fee_plus_provider_equals_amount`: platform fee plus provider amount must equal amount to two decimal places.
- Platform fee and provider amount must be non-negative.
- Refunded amount must be non-negative and cannot exceed amount.
- Booking foreign key uses ON DELETE RESTRICT.
- Customer and provider foreign keys reference `profiles(id)` and use ON DELETE RESTRICT.
- Primary key on payment ID.

**Quote approval function owner/ACL confirmed:**
- Function owner: `postgres`.
- SECURITY DEFINER: true.
- EXECUTE granted to `authenticated` and `service_role`; postgres owner also has EXECUTE.
- The returned ACL does not list PUBLIC, so no PUBLIC EXECUTE grant is evidenced.

**Security interpretation:** the unique booking constraint is a strong concurrency/idempotency backstop for one payment row per booking, and the financial checks protect important amount invariants. They do not replace validation of customer/provider/currency/fee snapshot/status consistency when reusing an existing payment. The function's authenticated grant is consistent with its internal `auth.uid()` customer ownership check, but the service_role execution path should be reviewed for intended use. SECURITY DEFINER still requires review of all table access, function dependencies and returned payment columns.

This closes the specific evidence gap about one-payment-per-booking uniqueness and the function's owner/EXECUTE ACL. It does not close the broader booking-write audit.

### K-030 — Payment transition RPC caller authorization must be verified

Owner supplied the live definition of `public.transition_payment(p_payment_id uuid, p_new_status payment_status, p_payfast_reference text, p_payload jsonb)` on 2026-11-30.

**Positive controls observed:**
- SECURITY DEFINER with explicit `search_path = public`.
- Locks the target payment row with `FOR UPDATE`.
- Enforces an explicit payment status transition map.
- Updates lifecycle timestamps and `updated_at`.
- Records a payment event in the same function transaction.
- Returns the updated payment row.

**High-risk observation:** the function body contains no `auth.uid()`, role check, booking/customer/provider ownership check, or explicit proof that a PayFast notification has been validated. The function therefore relies on its EXECUTE ACL and trusted caller paths for authorization. Because it is SECURITY DEFINER, the ACL is a critical security boundary.

**Additional verification required:**
- Inspect function owner and EXECUTE ACL; determine whether `authenticated`, `anon`, `service_role` or PUBLIC can execute it.
- Search all application/edge/cron callers and ensure only the trusted PayFast ITN/backend path can request externally driven payment transitions.
- Verify enum labels against the function and application state machine. The supplied function uses `partially_refunded`; previously reviewed application state documentation used `partial_refunded`. Resolve the exact live enum spelling and caller mapping before changes.
- Validate/limit caller-supplied `p_payload` size and contents; ensure secrets, credentials and unnecessary personal data are not recorded.
- Verify that the function is not exposed to a caller that can set arbitrary target statuses without the required evidence.

**Status:** security concern identified; exploitability depends on ACL and call graph, neither supplied yet. No code or SQL changed.

### K-031 — Payment transition RPC EXECUTE ACL verified as service-role only

Owner supplied live ACL output on 2026-11-30 for `public.transition_payment`:
- Owner: `postgres`.
- SECURITY DEFINER: true.
- EXECUTE: `postgres` and `service_role` only.
- No `authenticated`, `anon` or PUBLIC EXECUTE grant appears in the returned ACL.

**Assessment:** this materially reduces the previously identified direct-call risk from ordinary authenticated users. The function body has no caller identity check, but its execution is restricted at the database function ACL boundary to the trusted service role (and owner). Keep service-role credentials server-only and audit all backend callers. This is not a reason to relax validation in the PayFast ITN/backend path.

The remaining work is to verify all callers, service-role key isolation, enum spelling/state-machine parity, payload handling, and the payment outbox functions. No code or SQL changed.

### K-032 — Payment outbox RPC definitions reviewed; paid-state and retry controls need verification

Owner supplied live definitions on 2026-11-30 for:
- `claim_payment_processing_outbox(p_payment_id uuid DEFAULT NULL)`
- `complete_payment_processing_outbox(p_outbox_id uuid, p_claim_token uuid)`
- `retry_payment_processing_outbox(p_outbox_id uuid, p_claim_token uuid, p_available_at timestamptz, p_last_error text)`

**Positive controls observed:**
- All three functions are SECURITY DEFINER and set `search_path = public`.
- Claim uses `FOR UPDATE SKIP LOCKED`, limiting concurrent workers from claiming the same candidate row at the same time.
- Claim creates a fresh UUID claim token, increments attempts and sets a 10-minute lease.
- Expired/unlocked processing rows can be reclaimed; the new token invalidates the old worker's ability to complete/retry that claim.
- Complete and retry both require matching outbox ID, `status = 'processing'` and claim token.
- Retry truncates `last_error` to 2,000 characters.

**Gaps / risks requiring follow-up:**
1. Claim function does not visibly join/check `payments.status = 'paid'` before claiming. The application worker previously reviewed also did not select/check payment status before moving a confirmed booking to `in_progress`. A pending/failed payment could therefore be processed if an outbox row is present. Verify outbox creation trigger/function and add a paid-state invariant in the trusted processing path and preferably claim/processing transaction.
2. No maximum-attempt/dead-letter condition appears in the claim function. Confirm whether worker code imposes a hard retry cap and alert/manual review path; otherwise poison messages may retry indefinitely.
3. `p_available_at` is accepted as supplied with no visible bound; verify trusted service-role-only ACL and worker backoff calculation.
4. Claim permits a NULL `p_payment_id` to claim any eligible outbox row. This is expected for batch workers but requires strict function ACL.
5. These SECURITY DEFINER bodies contain no internal caller identity/role check. Their safety depends on function EXECUTE ACL and service-role key isolation. ACLs for all three functions are outstanding.
6. Confirm the outbox table has appropriate uniqueness (e.g. one row per payment/event as intended), status/attempt constraints, indexes for claim ordering/eligibility and safe RLS/table grants.
7. A 10-minute lease must exceed or be renewed for the maximum worker duration; otherwise a slow worker may lose its claim and overlap with a second worker. Verify Vercel maxDuration and worker execution time.

**Status:** function definitions reviewed; no code or SQL changed.

### K-033 — Outbox RPC ACLs and indexes verified; constraints output outstanding

Owner supplied live results on 2026-11-30.

**RPC ACLs:** `claim_payment_processing_outbox`, `complete_payment_processing_outbox` and `retry_payment_processing_outbox` are owned by `postgres`, SECURITY DEFINER, and EXECUTE is granted to `postgres` and `service_role` only. No `authenticated`, `anon` or PUBLIC grant appears in the returned ACLs. This is the intended least-privilege pattern for trusted background workers, provided service-role credentials remain server-only.

**Indexes confirmed:**
- `payment_processing_outbox_claim_idx`: partial B-tree on (`available_at`, `created_at`) for pending/processing rows.
- `payment_processing_outbox_pending_idx`: partial B-tree on (`available_at`, `created_at`) where status is not processed.
- `payment_processing_outbox_payment_event_unique`: UNIQUE (`payment_id`, `event_type`) — prevents duplicate outbox rows for the same payment/event pair.
- Primary key index on `id`.

**Evidence limitation:** owner supplied index output but no rows from the requested `pg_constraint` query. Do not infer whether there are additional CHECK or foreign-key constraints. Index overlap between the two claim/pending indexes should be reviewed against actual query plans before removing either.

**Still open:** paid-payment invariant, maximum retry/dead-letter handling, claim lease/runtime fit, exact table constraints/RLS/grants, and all trusted producer/worker call paths.

### K-034 — Payment outbox constraints verified

Owner supplied live `pg_constraint` output on 2026-11-30. Confirmed:
- `payment_processing_outbox_status_check`: status limited to `pending`, `processing`, `processed`.
- `payment_processing_outbox_payment_id_fkey`: payment_id references `payments(id)` with `ON DELETE CASCADE`.
- Primary key on outbox ID.
- UNIQUE(`payment_id`, `event_type`), consistent with the previously verified unique index.

**Assessment:** the table has a defined status domain, payment relationship and payment/event deduplication. No maximum-attempt CHECK constraint was shown. The FK's ON DELETE CASCADE means deleting a payment removes its outbox records; assess this against financial/audit retention and deletion controls. The unique key is a useful deduplication backstop but does not guarantee successful downstream delivery.

**Remaining outbox work:** enforce/verify paid-state before booking progression, verify retry cap/dead-letter policy, inspect outbox producer/trigger, confirm table RLS/grants and runtime/lease fit. No code or SQL changed.

### K-035 — Outbox worker/producer audit confirms paid-triggered enqueue but missing worker paid guard

Read-only review of `work/security-hardening` on 2026-11-30:
- `lib/payment-outbox.ts` claims an outbox row, loads payment fields `id, booking_id, customer_id, provider_id, amount`, but does not select or verify payment `status` before progressing a confirmed booking to `in_progress`.
- The worker uses a conditional booking update (`status = confirmed`) and tolerates already in_progress/completed/closed states. It sends customer/provider in-app and email notifications with stable idempotency keys and completes the outbox using the claim token.
- Retry uses exponential backoff, capped at one hour. The code does not impose a maximum attempt count or dead-letter state; it retries indefinitely unless another operational control intervenes.
- `app/api/cron/payment-outbox/route.ts` has `maxDuration = 60`, requires exact CRON_SECRET bearer authorization, and processes up to 25 records. `vercel.json` schedules it once daily at `0 3 * * *`.
- The PayFast ITN route also invokes the worker synchronously after a payment becomes paid and retries unfinished work on a duplicate ITN.
- `Supabase/PaymentProcessingOutbox.sql` defines an AFTER UPDATE trigger on payments that enqueues only on a transition into `paid`, using ON CONFLICT DO NOTHING. This is a strong producer-side invariant in the documented SQL.
- `Supabase/PaymentOutboxClaimOwnership.sql` documents the claim-token implementation with a 10-minute lease. The earlier base SQL has a 2-minute lease. Live function output supplied by owner confirms the current 10-minute version. Treat these SQL files as historical/reconciliation artifacts, not proof of live schema state.

**Reliability concern:** the once-daily cron is not a suitable retry cadence for a retry delay that begins at 30 seconds and grows to at most one hour. A transient failure after the ITN attempt may remain pending until another ITN arrives or the next daily cron run. Consider a more frequent cron within Vercel plan limits, plus alerting.

**Additional concern:** a 10-minute lease is comfortably longer than the cron route's 60-second maxDuration, but synchronous ITN route runtime configuration should also be checked. Worker email/network calls can consume runtime; keep processing bounded.

**Next:** inspect live payments trigger/function and its ACL, reconcile actual outbox producer to checked-in SQL, decide max-attempt/dead-letter/manual recovery policy, and add a paid-status guard in the trusted worker (ideally also at claim/processing boundary). No code or SQL changed.

### K-036 — Live payment outbox producer trigger verified

Owner supplied live Supabase trigger/function definitions on 2026-11-30:
- `payments_enqueue_paid_outbox` invokes postgres-owned SECURITY DEFINER function `public.enqueue_paid_payment_outbox()`, with fixed `search_path = public`.
- Function inserts `(NEW.id, 'payment_confirmed')` only when `NEW.status = 'paid'` and `OLD.status IS DISTINCT FROM 'paid'`; duplicate rows are ignored with `ON CONFLICT (payment_id, event_type) DO NOTHING`.
- This confirms the live producer implements the expected transition-to-paid enqueue invariant.
- `payments_set_updated_at` invokes a postgres-owned non-SECURITY-DEFINER timestamp function.
- `payments_snapshot_fee` invokes postgres-owned SECURITY DEFINER `snapshot_payment_fee()` with fixed search_path. It preserves existing fee snapshots on status-only updates when amount is unchanged and an old fee percentage exists; otherwise it reads configured platform fee (default 15%, clamped 0–100) and calculates platform/provider amounts.

**Assessment:** producer-side outbox enqueue is sound based on supplied function definition. It does not replace the worker's independent payment-status verification. The worker gap remains: it omits payment.status and can progress a confirmed booking without explicitly proving paid state.

**Evidence still needed:** trigger timing/events (BEFORE/AFTER and INSERT/UPDATE) for all three triggers; the supplied output contains names and function definitions but not trigger event metadata. Also verify the live payment transition RPC and fee snapshot trigger timing before changing payment logic.

### K-037 — Live payment trigger timing and events verified

Owner supplied live `pg_trigger` metadata on 2026-11-30:
- `payments_enqueue_paid_outbox`: AFTER UPDATE.
- `payments_set_updated_at`: BEFORE UPDATE.
- `payments_snapshot_fee`: BEFORE INSERT OR UPDATE.

This confirms the outbox event is inserted after a payment row has transitioned to paid, while updated_at and fee snapshot logic execute before the payment row is written. Combined with the supplied function definitions, the enqueue trigger checks transition-to-paid and deduplicates by payment/event. No INSERT trigger for outbox enqueue was shown; this is consistent with the intended lifecycle where payment is created pending and later transitions to paid.

The producer-side audit is now complete based on supplied live trigger metadata and definitions. The worker's independent paid-state guard remains an application remediation item. Next audit focus: PayFast ITN validation and transition caller chain, including source IP/proxy handling, merchant/signature/amount/currency checks, idempotency and runtime.

### K-038 — PayFast ITN audit identifies payment retry and request-hardening gaps

Read-only review of `app/api/payfast/notify/route.ts`, `lib/payfast/config.ts`, `lib/payfast/signature.ts`, `lib/payfast/checkout.ts`, `lib/payments.ts` on 2026-11-30.

**Positive controls:**
- Uses separate sandbox/live validation endpoints based on server configuration.
- Checks merchant ID, ITN signature, expected payment amount (within R0.01), and PayFast server-side validation response.
- Uses the documented PayFast IPv4 CIDR ranges; the current list matches the ranges in PayFast developer documentation reviewed during this audit.
- Looks up the payment by internal `m_payment_id`; uses the service-role Supabase client only in the server-side route.
- Handles duplicate paid ITNs without attempting paid → paid; retries outbox processing.
- Checkout verifies authenticated customer ownership and pending payment state, builds amount from the stored payment row, signs checkout fields server-side, and uses configured notify URL.
- PayFast secrets are read server-side from environment variables.

**Issues requiring remediation/design:**
1. Failed-payment retry: checkout only permits `pending`, but application state machine permits `failed → processing`. ITN COMPLETE handling only transitions pending → processing, then always attempts processing → paid. A failed payment retried successfully can therefore fail to transition and return 500. Add explicit failed → processing handling, with concurrency-safe state re-read/transition.
2. Existing PayFast transaction ID: mismatch is checked only when payment is already paid. For non-paid payments, a previously stored `payfast_payment_id` can be overwritten. Validate transaction reference consistency before accepting a new ITN.
3. Payment status allowlist: COMPLETE processing should explicitly allow only pending, failed, or processing states (with a safe idempotent paid branch); reject/alert terminal or otherwise invalid statuses before metadata writes.
4. Request parsing: no explicit body-size cap, content-type validation, duplicate-key rejection, or required-field format/length bounds. URLSearchParams values are collapsed into a plain object; duplicate parameters can be ambiguous. Add bounded form parsing and strict field validation.
5. Signature comparison uses ordinary lowercased string equality, not constant-time comparison. Use fixed-length hex validation and crypto.timingSafeEqual on buffers.
6. IP extraction prefers the first X-Forwarded-For value and falls back to X-Real-IP. Vercel documents that it overwrites X-Forwarded-For and that X-Real-IP is equivalent, but an upstream proxy can affect header behaviour. Confirm deployment topology; prefer the Vercel-provided trusted client-IP header where applicable and reject malformed/multiple untrusted sources. Do not blindly trust client-supplied forwarding headers outside the documented Vercel ingress.
7. No explicit payment currency check is visible. PayFast ITN payload shown in current docs does not include currency; enforce that the stored payment currency is the supported ZAR currency for this merchant before accepting the ITN.
8. The route has no explicit `maxDuration`; server-side PayFast validation network call and synchronous outbox processing can extend ITN execution. Add bounded timeouts and move nonessential work to outbox-only processing if runtime is constrained.
9. Checkout sends customer profile name/email and booking description to PayFast; confirm required fields/minimisation and avoid unnecessary personal data in item descriptions. Validate configured return/notify URLs against trusted HTTPS origins to prevent accidental unsafe configuration.
10. PayFast source IP ranges are hard-coded; add an owner for periodic review against official PayFast docs and update procedure. The currently reviewed ranges match PayFast's published list at audit time.

**Official reference checks:** PayFast ITN documentation specifies signature validation, source IP validation, amount comparison and server-side validation; Vercel documents its request IP headers and X-Forwarded-For overwrite behaviour. See official developer docs and Vercel request-header docs in audit notes.

**Status:** audit only. No application code, SQL, environment variables or deployment settings changed.

### K-039 — PayFast Batch 1 partial implementation; retry checkout contract remains unverified

Implementation authorised by owner and committed directly to `work/security-hardening` on 2026-11-30:
- `lib/payfast/signature.ts`: added fixed-length hexadecimal validation and Node `crypto.timingSafeEqual` signature comparison.
- `app/api/payfast/notify/route.ts`: added 64 KiB streaming body cap, form content-type enforcement, duplicate-key rejection, parameter count/key/value length bounds, UUID and PayFast transaction ID format validation, explicit COMPLETE/CANCELLED allowlist, ZAR currency enforcement, decimal-safe integer-cent amount comparison (±1 cent), PayFast validation request timeout (10 seconds), Node runtime and 60-second maxDuration.
- IP extraction now prefers Vercel `X-Real-IP`; fallback accepts only a single `X-Forwarded-For` entry. Confirm actual ingress topology before relying on fallback.
- COMPLETE ITN handling now allows failed → processing → paid, matching the application state machine; the existing stored PayFast transaction ID mismatch exception remains limited to failed state to permit a new transaction after a failed attempt.

**Not yet complete:** `lib/payfast/checkout.ts` still permits only pending payments, so customer-initiated retry cannot yet be confirmed as functional. The live `transition_payment` function body and payment event recording semantics must be inspected before changing checkout retry or clearing/replacing provider transaction references. A failed attempt may have an old PayFast transaction ID; a robust retry should preserve attempt history and bind each ITN to the correct attempt. Do not weaken transaction-reference checks to make retries work.

**Validation status:** no local working tree/runtime was available through the GitHub file-edit operation; `npm run lint`, `npx tsc --noEmit`, `npm run build`, automated tests and live ITN tests have NOT been run. No database SQL, environment variables, Vercel settings, deployments, or protected branches changed.

### K-040 — Failed-payment retry requires durable attempt correlation before checkout is enabled

Follow-up review of the live `transition_payment` definition supplied by owner and current checkout/ITN source:
- The RPC permits `failed → processing` and records each transition in `payment_events`, including `p_payfast_reference` and JSON payload. It updates the payment row's `payfast_reference` when supplied but does not update `payfast_payment_id`.
- Checkout currently only accepts `pending`.
- ITN stores `payfast_payment_id` on the payment row before calling transition RPC. A prior transaction ID can therefore remain on a failed payment and must not be overwritten by a new transaction notification without a durable attempt correlation mechanism.
- The ITN handler now rejects a transaction ID that differs from an already stored `payfast_payment_id`, including when payment status is failed. This deliberately prevents stale/foreign transaction replacement, but means retry must first establish a new expected attempt safely.
- Do not simply allow failed checkout and relax the mismatch check. Implement an attempt model: create a unique server-generated attempt ID before redirect, persist it durably with an immutable attempt record, include it in signed PayFast custom fields, and have ITN validate the attempt ID and transaction lifecycle before applying a result. This likely requires a new table/RPC or equivalent database design and owner approval for SQL.
- Until that database contract exists, leave failed checkout blocked and describe retry as incomplete. The earlier ITN failed→processing branch is only safe once attempt correlation is enforced.

**Additional consistency concern:** ITN currently updates `payfast_payment_id` and metadata directly before the `transition_payment` RPC. If the RPC fails, the transaction reference/metadata may be written while payment status remains unchanged. A future atomic RPC should validate expected status, expected attempt, amount/currency and transaction ID, then update payment, event and outbox atomically.

### K-041 — Outbox worker now independently requires paid ZAR payment

Owner-authorised application change committed to `work/security-hardening`:
- `lib/payment-outbox.ts` now selects `status` and `currency` from the payment row.
- Before loading/progressing the booking or sending any customer/provider payment notifications, the worker requires `payment.status === 'paid'` and `payment.currency === 'ZAR'`.
- On mismatch, processing fails closed and follows the existing retry path; no booking transition or payment-confirmed notification is performed.

Commit: `796c0dfd09c17baec6d8de46eeb92a1b6d5c2755`.

**Remaining:** the existing outbox schema has no dead-letter status and the worker has no maximum-attempt cap. Do not silently mark poison events processed. Add a controlled dead-letter/manual recovery model through a reviewed database migration and operational alerting. Cron cadence remains daily while backoff caps at one hour; this is a reliability mismatch and requires Vercel plan-aware schedule change. No SQL/deployment changes made.

### K-042 — Payment attempt design documented; migration awaits schema reconciliation and owner policy approval

Added `project-governance/PAYMENT_ATTEMPTS_DESIGN.md` (commit `fabde9c054500471c2d95661f4e4c7c3ee3ddcc6`). The proposal separates parent payment from individual PayFast attempts, introduces server-generated signed attempt correlation, authenticated customer attempt creation, service-role-only atomic ITN application, stale-attempt handling and immutable attempt history.

No executable migration was added to the active migration chain. The repository migration README confirms the payments base schema is not reconstructed in the ordered chain. Before executable SQL, inspect full live `payment_events` schema/enum/grants/RLS and reconcile the deployment baseline. Owner must approve expiry, retry cap, late-success policy and migration approach. No database or Vercel changes made.

### K-043 — Owner approved PayFast payment attempt policy

On 2026-11-30 the owner approved:
- 30-minute checkout-attempt lifetime;
- maximum five attempts per payment;
- late success for an expired/older attempt is sent to manual reconciliation and must not automatically mark the parent payment paid;
- after five attempts, further customer checkout attempts are blocked pending support/manual recovery.

Recorded in `project-governance/PAYMENT_ATTEMPTS_DESIGN.md`. Implementation remains gated on payment_events schema/ACL/RLS reconciliation and a reviewed atomic RPC/migration. No live DB changes.

### K-044 — payment_events table grants supplied; remaining schema evidence outstanding

Owner supplied live table grants on 2026-11-30:
- `authenticated`: SELECT only.
- `service_role`: SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER, TRUNCATE.
- `postgres`: full listed privileges.

**Assessment:** ordinary authenticated clients cannot directly insert, update or delete payment event rows through table grants. This supports the intended audit-event write boundary. Confirm RLS is enabled and inspect SELECT policies because authenticated has SELECT. Still require columns, constraints, indexes and RLS policy output before finalising the payment-attempt migration and RPC contract. No database changes.


### K-045 — Live payment_events schema and participant-read exposure (2026-11-30)

Owner supplied the live `public.payment_events` columns, constraints, indexes, RLS policy and previously reported grants.

Confirmed columns: UUID primary key; required `payment_id`; required enum `event_type` (`payment_event_type`); nullable `payfast_reference`; required JSONB `payload` defaulting to `{}`; and required `created_at` defaulting to `now()`. The payment FK uses ON DELETE RESTRICT. Indexes exist on payment_id, event_type and created_at DESC, in addition to the primary key.

RLS policy `payment_events_read` grants SELECT visibility to authenticated users when the linked payment belongs to them as customer/provider, or `is_admin()` is true. Previously supplied grants show authenticated SELECT only; service_role and postgres have broader privileges. No INSERT/UPDATE/DELETE policy was returned.

**Security concern:** the SELECT policy exposes every column of an eligible event row, including the complete `payload` JSONB. The current ITN route appears to write curated fields (reason, PayFast transaction ID, status and amount fields), but all event producers and live RPC payload construction must be inspected before concluding that payload contents are safe for customer/provider visibility. Consider separating private raw provider payload/diagnostics from participant-visible event summaries, or exposing a restricted view/RPC.

**Remaining evidence:** obtain the live enum labels for `payment_event_type` and `payment_status`; inspect all event insert paths and the full live `transition_payment` function body; determine whether RLS is enabled and whether FORCE RLS applies to payment_events. Do not apply SQL or change grants/policies without explicit owner approval.


### K-046 — Payment enum parity and payment_events RLS mode confirmed (2026-11-30)

Owner supplied live enum labels and RLS flags:
- `payment_status`: pending, processing, paid, failed, cancelled, partially_refunded, refunded, disputed, chargeback, chargeback_reversed.
- `payment_event_type`: payment_created, payment_pending, payment_processing, payment_completed, payment_failed, payment_cancelled, refund_requested, refund_completed, partial_refund_completed, dispute_opened, dispute_resolved, chargeback_opened, chargeback_reversed, provider_payout_pending, provider_payout_completed, provider_payout_reversed.
- `payment_events`: RLS enabled = true; FORCE RLS = false.

Compared with `lib/payments.ts` on `work/security-hardening`, the application `PaymentStatus` values and `PaymentEventType` union match the live enum labels, including `partially_refunded` and `partial_refund_completed`. The status-to-event mapping also uses `payment_completed` for paid. No enum-name mismatch is evidenced by this comparison.

RLS is enabled but not forced. This is not by itself a vulnerability: table owners and BYPASSRLS roles can bypass ordinary RLS semantics, and service_role is intentionally privileged. Verify actual function owners, execution roles and grants for any SECURITY DEFINER path; do not rely on FORCE RLS as a substitute for correct privileged-function checks.

Still outstanding: full live `transition_payment` body and every event producer/payload; determine whether any participant-readable payload contains internal or personal data. No SQL or application changes made.


### K-047 — Live transition_payment and PayFast ITN transaction-boundary review (2026-11-30)

Owner supplied the full live `public.transition_payment(uuid,payment_status,text,jsonb)` definition. It is SECURITY DEFINER with fixed `search_path=public`; previously supplied ACL restricts EXECUTE to postgres/service_role. The function locks the payment row FOR UPDATE, enforces the expected state transition allowlist, updates payment status/reference/lifecycle timestamps, inserts a corresponding payment_events row, and returns the payment. A failure in the function rolls back its payment update and event insert together. A transition to paid also activates the existing AFTER UPDATE paid-outbox trigger in the same database transaction.

The live transition allowlist matches the application state machine and live enum labels. It permits failed→processing, but this alone does not make retry safe: there is no attempt ID, attempt expiry, attempt number, transaction-to-attempt binding, amount/currency validation or transaction ID consistency check inside the RPC. These checks are currently partly performed by the ITN route before the RPC and are not protected by one atomic database boundary.

Current ITN route reviewed on `work/security-hardening` (GitHub source SHA `4c22d18cdab252720dd334bb21086f0c26d32c05`):
- It validates source IP, merchant ID, signature, required fields, PayFast server validation, ZAR currency and amount tolerance; it rejects an incoming PayFast transaction ID if it differs from the existing payment.payfast_payment_id.
- It then directly updates `payments.payfast_payment_id`, `payfast_reference` and `metadata` before calling `transition_payment`.
- For pending/failed payments it calls transition_payment once for processing and again for paid. These are separate transactions, not one atomic ITN operation.
- Therefore reference/metadata can persist if a later state transition fails. A transient failure after processing but before paid leaves a processing payment and depends on a subsequent notification/recovery path.
- Concurrent duplicate ITNs can both read pending before either transition. The first can move pending→processing; the second then attempts pending→processing and receives an invalid-transition error. The row lock prevents simultaneous state mutation, but the route does not consistently treat this race as idempotent duplicate success.
- Duplicate notifications for already-paid payments are handled separately and trigger outbox processing.

Current checkout source reviewed on `work/security-hardening` (SHA `423697b1d3484d8ea4902dd92e6539d6484c80ac`): customer ownership is checked and only `pending` payments can be checked out. No attempt record or signed attempt correlation field is currently created.

Event payload exposure: the current ITN route passes curated payload fields (reason, PayFast transaction ID, payment status, and gross/fee/net amounts) to transition_payment; no complete raw ITN body is passed in the inspected route. However, authenticated participants can SELECT the full payload JSONB for their payment. Review every other event producer before concluding all event payloads are safe. The service role also has UPDATE/DELETE grants on payment_events, so "immutable" is an application convention, not a database-enforced property.

**Required remediation design:** replace the multi-call ITN write sequence with a single service-role-only atomic RPC that locks and validates the payment and specific attempt, verifies expected amount/currency and transaction identity, applies the permitted state transition, records a participant-safe event, updates the payment transaction reference, and relies on the paid trigger to enqueue the outbox. Expired/older attempts must be recorded for manual reconciliation and must not automatically mark the parent payment paid. Make duplicate ITNs idempotent under concurrent delivery. Add a deliberate private/raw provider-payload strategy if raw diagnostics are needed.

No code, SQL, grants, RLS, Vercel configuration or deployment changes were made during this review. Build/lint/tsc/tests have not been run.


### K-048 — Payment attempt design refined; cancellation semantics and migration baseline remain blocked (2026-11-30)

The detailed proposal is in `project-governance/PAYMENT_ATTEMPTS_DESIGN.md` commit `536ba6b93c42b21ca623c994ba7b0d1c8cbc21f0`. It defines a payment-attempt child table, amount/currency snapshots, attempt sequence and cap, one active attempt, 30-minute expiry, row-lock ordering, current-attempt-only completion, duplicate idempotency, stale/late manual review, participant-safe event payloads, and one atomic service-role ITN RPC.

Official PayFast ITN documentation confirms custom string fields `custom_str1`–`custom_str5` are returned to the merchant in the ITN. Proposed `custom_str1` will carry the database-generated attempt UUID, included in the signed checkout fields. Sandbox round-trip/signature verification remains a release prerequisite. Source: https://developers.payfast.co.za/docs/itn-instant-transaction-notification/

**Owner decision required:** cancellation semantics for an individual once-off checkout attempt. Recommended: browser cancel_url is not payment evidence and must not mutate payment status; leave attempt open until verified ITN outcome or 30-minute expiry. A verified gateway cancellation should close only the matching current attempt, and parent payment should become retryable only if no newer active attempt exists. Confirm before implementation.

**Migration blocker:** ordered migration chain does not reconstruct authoritative payments, payment_events, outbox and notifications base schema. Need schema-only export from a reconciled non-production Supabase environment, object-by-object reconciliation against existing ordered migrations and standalone SQL, clean-database replay, and staging schema diff. Do not add executable payment migration or run production SQL before this is completed and separately approved.
