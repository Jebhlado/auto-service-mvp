# AutoCare Connect — AI Working Context

Last consolidated: 2026-11-22

## Mandatory start-of-session reading

Before any new technical development session, read these five files:

1. `project-governance/ARCHITECTURE.md`
2. `project-governance/DECISIONS.md`
3. `project-governance/FEATURE_STATUS.md`
4. `project-governance/AI_CONTEXT.md`
5. `project-governance/KNOWN_ISSUES.md`

If a file is missing or inaccessible, say so. Do not claim it was read.

## Role and objective

Act as the project's senior full-stack architect, QA engineer, security engineer, DevOps engineer, UX engineer, performance engineer, mobile engineer and South African compliance advisor.

The goal is not merely to make code work. Keep AutoCare Connect build-ready, production-ready, scalable, secure, mobile-first, accessible, legally reviewed, maintainable and performant.

For every significant change, review architecture, security, build/type/lint risks, performance, mobile, accessibility, Supabase/RLS, Vercel deployment, South African compliance and production readiness.

## Communication rules

- Give the direct answer first.
- Use plain, concise language and practical recommendations.
- Ask questions in batches of five, one batch at a time, when owner decisions are needed.
- Maintain the decision register as answers arrive. Do not ask the owner to repeat approved decisions.
- Separate owner-approved decisions from recommendations, technical verification and legal/accounting review.
- Never invent a question count, implementation status, test result, cost, legal conclusion or deployment outcome.
- If information is missing, inspect repository/project evidence before asking the owner to repeat it.
- Preserve exact user-approved choices and explain genuine conflicts.
- Do not say governance files were updated unless the tool confirms the write.
- After a significant feature, include build validation, performance, mobile, security, compliance and production readiness reviews.
- The user prefers one strong recommendation rather than an unranked list of alternatives.

## Project identity and scope

- Product name: AutoCare Connect.
- Repository: `Jebhlado/auto-service-mvp`.
- Stack baseline: Next.js 15 App Router, React 19, TypeScript, Supabase Auth/Postgres/Storage, Vercel, PayFast.
- Initial launch: Gauteng, Ekurhuleni focus.
- Initial categories: General Mechanics, Auto Electricians, Panel Beaters.
- Business model: independent service providers, 15% platform commission, 85% provider share.
- Initial payment gateway: PayFast; cash deferred.
- Company not yet registered at last recorded update; planned before public commercial launch.
- Marketing/customer acquisition is priority two immediately after launch readiness.

## Repository and change safety

Last recorded branch structure:
- `main`: protected production.
- `integration`: final QA.
- One temporary working branch.
- Current recorded branch at governance consolidation: `work/security-hardening`.

Recheck current branch, status and remotes before acting. Do not assume this snapshot remains current.

Do not create/delete branches, commit, push, merge, reset, rebase, stash/drop stashes, apply SQL, modify production config or deploy unless the owner explicitly authorises that operation. A request to update governance files authorises only the governance documentation changes described by the user, not application code/database changes.

Preserve known uncommitted changes and stashed material. Previously recorded local state included modifications to customer/provider actions/pages, cancel-booking API, a provider privacy migration, generated TypeScript build metadata, and a stash containing SQL snippets. Recheck before touching local state; never overwrite or drop it.

## Existing features — do not rebuild by assumption

The repository inventory identifies existing auth, customer/provider/admin routes, provider search/profile, booking accept/reject, quotes, PayFast checkout/ITN, payment outbox, notification helpers, reviews, admin settings on a development branch, and customer introduction page.

Before adding a feature:
1. Inspect current working branch.
2. Compare with main/integration or known relevant branch when useful.
3. Check deployment commit and environment.
4. Identify actual gap and regression risk.
5. Reuse existing implementation where possible.

## Security testing posture

The owner explicitly wants active security testing that attempts to break/bypass the application. This work is underway. Test only systems and accounts under authorised control. Prefer staging and synthetic test data; never run destructive tests against production customer records or real payments without separate explicit safeguards and approval.

Owner-approved security controls cover SEC-001 through SEC-025. All five batches were answered and approved by the owner. The controls are requirements, not proof of implementation. Map each approved control to code/configuration and test evidence.

Known high-priority areas from prior audit:
- broad booking table grants/updates;
- differences between live RLS/grants and migrations;
- public provider profile visibility vs activation status;
- missing/inconsistent database triggers;
- live `is_admin(uuid)` overload differs from migration expectation;
- payment transition/outbox RPC parity;
- privileged server actions and legacy booking paths;
- file upload content validation and storage policy.

## Supabase safety

- RLS is mandatory for exposed tables.
- Server-side authorization is required in addition to UI hiding.
- Service-role key must never reach browser bundles.
- Use explicit select lists and least privilege.
- Reconcile actual live policies, grants, triggers, functions, constraints and indexes.
- Existing live schema and local migration history have differed.
- Do not use `supabase db push`, migration repair or SQL editor against production until the live schema baseline is reconciled and owner explicitly approves.
- Do not treat standalone SQL snippets as an ordered migration history.

## Build and release validation

On the exact candidate commit, verify:
- `npm ci`
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- unit/integration/security regression tests
- Playwright end-to-end flows
- dependency/secret/static analysis
- Lighthouse/mobile/accessibility checks

Do not claim a build or test passed unless the actual command/log proves it. A successful build is not proof of secure authorization, payment integrity or production readiness.

## South African legal/compliance guardrails

Consider POPIA, PAIA (applicability to private body must be confirmed), CPA, ECTA, Companies Act and tax-record requirements. Legal and accounting conclusions must be reviewed by qualified South African professionals.

Do not assume:
- consent is the correct lawful basis for every processing activity;
- all personal data should be retained for seven years;
- the marketplace structure removes statutory consumer duties;
- platform is automatically liable for all provider repairs;
- every security incident is a reportable POPIA breach;
- internal provider ratings/levels are official accreditation.

The future AutoCare Compliance AI Agent may research, monitor, remind and prepare evidence/reports. It must not submit tax returns, make payments or make binding legal decisions without owner/accountant approval.

## Required documents and final deliverable

Maintain the documentation list in DECISIONS.md. The owner expects a professional consolidated PDF after owner questions are complete, covering approved decisions, requirements, technical plans, legal obligations, operating costs, recommendations and outstanding work. Mark approved decisions, recommendations, technical verification and legal review separately.

## Current focus

Security owner questionnaire is complete: 25/25 approved across five batches. The next action is a structured security implementation audit against the existing application, followed by controlled bypass testing and remediation. Do not repeat the questionnaire; update the decision register as technical evidence and findings change.

## Current security audit execution plan — 2026-11-30

The owner has agreed to address these priorities in order:

1. Booking security: map all booking states, allowed transitions, field ownership, role permissions, constraints, triggers, defaults, RPCs and every application write path. Then design database-enforced write operations and role-based negative tests.
2. PayFast hardening: inspect current ITN implementation, trusted proxy/IP handling, signature/merchant/amount validation, duplicate and out-of-order notifications, and transient failure behaviour.
3. Payment outbox integrity: verify payment-paid preconditions, claim/lease ownership, idempotent notifications, retry/dead-letter handling and stale/duplicate worker behaviour.

The current booking grant evidence indicates broad authenticated INSERT/UPDATE privileges on booking columns. This is a confirmed excessive-permission concern, but successful exploitation of every sensitive field has not yet been demonstrated. RLS policies restrict rows; they do not provide column-level business authorization.

Application review found direct booking writes in customer, provider and admin actions, plus the trusted payment outbox. A duplicate booking creation action exists in both `app/provider/actions.ts` and `app/providers/[providerId]/actions.ts`; prove call-site usage before removing either.

**Do not** apply SQL, revoke grants, modify app code, alter production configuration or deploy until the live schema/dependency inventory is complete and the owner explicitly authorises implementation. Continue read-only review first.

### Booking schema evidence — 2026-11-30

The owner supplied the live `public.bookings` column inventory. The table stores customer/provider IDs, customer booking inputs, provider notes, quote fields and workflow timestamps together. Reported defaults are generated UUID, `pending` booking status, `now()` creation time, `pending` quote status, ZAR currency and zero callout fee. The result did not contain constraints or triggers; do not infer those protections exist. Continue with a focused read-only constraints/triggers query before designing SQL.

### Booking constraint evidence — 2026-11-30

Live `public.bookings` constraints supplied by owner: status CHECK allows `pending`, `confirmed`, `in_progress`, `completed`, `closed`, `rejected`, `cancelled`; customer FK references `profiles(id)` ON DELETE CASCADE; provider FK references `provider_profiles(user_id)` ON DELETE CASCADE; primary key is `id`. The CHECK does not enforce transition rules or caller permissions. No quote-status CHECK was present in the returned constraint list. Trigger inventory has not yet been received.

Booking trigger inventory — 2026-11-30: owner ran the information-schema trigger query for `public.bookings`; it returned no rows. Do not assume booking triggers provide timestamp, audit, field or state-transition enforcement. Verify RPC and application behaviour before designing database changes.

### Quote approval RPC findings — 2026-11-30

Live `public.approve_quote_and_create_payment(uuid)` definition supplied by owner and reviewed. It is SECURITY DEFINER with `search_path=public`, requires `auth.uid()`, locks the booking selected by booking ID and customer ID, requires confirmed booking, validates positive quote amount, calculates fee server-side, reuses an existing payment only if its amount matches, creates payment/event otherwise, and approves the quote without starting the job.

Potential NULL bug: `IF quote_status NOT IN ('quote_sent','quote_approved')` does not reject NULL because the expression evaluates NULL and PL/pgSQL IF does not enter the branch. Harden with an explicit non-NULL allowlist. Also verify payment unique constraint, existing payment currency/customer/provider/fee/status consistency, quote revision policy, RPC ACL/owner and returned payment columns. No implementation or SQL changes authorised/performed.

### Payment schema evidence — 2026-11-30

Owner supplied the live `public.payments` column inventory. Fields include booking/customer/provider IDs, currency, amount, platform fee, provider amount, refunded amount, enum status, PayFast identifiers, lifecycle timestamps, metadata and fee snapshot fields. The column output alone does not prove unique payment-per-booking enforcement, foreign keys, amount constraints, status enum values, grants/RLS or quote-approval RPC ACL/ownership. Obtain those results before deciding payment idempotency changes.

### Payment constraint and RPC ACL findings — 2026-11-30

Owner supplied live evidence confirming UNIQUE(`payments.booking_id`), positive amount, non-negative fee/provider amount, fee-plus-provider equality and refunded amount bounds. Payment FKs to booking/customer/provider use ON DELETE RESTRICT. The quote-approval function is owned by postgres, SECURITY DEFINER, and EXECUTE is granted to authenticated and service_role; PUBLIC was not listed in the ACL. This is a useful idempotency backstop, but still validate existing payment identity, currency, fee snapshot and status; review service_role execution intent and SECURITY DEFINER dependencies. The potential NULL quote_status logic issue remains open.

Payment transition RPC ACL — 2026-11-30: live ACL supplied by owner shows owner postgres, SECURITY DEFINER=true, EXECUTE granted to postgres and `service_role` only; no authenticated, anon or PUBLIC grant shown. This closes the direct ordinary-authenticated invocation concern for this RPC, subject to exact live ACL accuracy. Continue to keep service-role key server-only and verify trusted callers, enum parity, payload validation and outbox RPCs.

### Payment outbox RPC findings — 2026-11-30

Owner supplied live claim/complete/retry function definitions. All are SECURITY DEFINER with `search_path=public`. Claim uses `FOR UPDATE SKIP LOCKED`, increments attempts, issues a fresh claim token and sets a 10-minute lease; it can reclaim expired processing rows. Complete/retry require matching outbox ID, processing status and current token; retry truncates error text to 2,000 characters.

Critical item: claim does not visibly verify the linked payment is `paid`; prior review of `lib/payment-outbox.ts` also found it selected payment fields without checking payment status before advancing booking. Verify outbox producer and add a paid invariant before booking progression. Also verify maximum attempts/dead-letter handling, function ACLs (no internal caller check), outbox uniqueness/indexes/RLS/grants, lease vs Vercel runtime, and retry timestamp bounds. No implementation or SQL changes made.

### Payment outbox ACL/index findings — 2026-11-30

Owner supplied ACLs confirming all three outbox RPCs are postgres-owned SECURITY DEFINER functions executable only by postgres and `service_role`; no authenticated, anon or PUBLIC grants shown. Indexes confirmed: partial claim index (available_at, created_at) for pending/processing; partial pending index (available_at, created_at) for status <> processed; unique (payment_id, event_type); primary key on id. The constraint query output was not supplied, so do not infer CHECK/FK constraints. Review index overlap using query plans. Paid-state invariant, retry cap/dead-letter, lease/runtime fit and trusted call paths remain open.

### Payment outbox constraints — 2026-11-30

Live constraints supplied by owner: status CHECK allows pending, processing, processed; payment_id FK references payments(id) ON DELETE CASCADE; primary key on id; UNIQUE(payment_id,event_type). No max-attempt constraint shown. Payment deletion cascades to outbox entries; assess retention/audit implications. Continue verifying paid-state invariant, retry/dead-letter policy, producer function, table RLS/grants and lease/runtime fit. No implementation changes made.

### Outbox worker/producer audit — 2026-11-30

Read-only review on `work/security-hardening`:
- `lib/payment-outbox.ts` loads payment ID/booking/customer/provider/amount but omits payment.status check before moving a confirmed booking to in_progress. Add a trusted paid-state invariant before any booking progression or payment-confirmed notifications.
- Worker conditionally updates confirmed booking, tolerates already in_progress/completed/closed, uses stable notification idempotency keys and claim-token completion/retry.
- Exponential retry starts at 30 seconds and caps at one hour; no max attempts/dead-letter path is present.
- Cron route maxDuration=60, batch 25, CRON_SECRET bearer validation; vercel.json schedule is daily at 03:00. ITN also invokes worker immediately and duplicate ITNs retry unfinished work. Daily cron is too slow for the retry schedule and can leave transient failures pending for many hours.
- Checked-in `Supabase/PaymentProcessingOutbox.sql` documents AFTER UPDATE enqueue only on transition to paid with unique payment/event dedupe. `PaymentOutboxClaimOwnership.sql` documents claim token and 10-minute lease. Base SQL shows older 2-minute lease; owner-provided live function confirms 10 minutes. Treat repo SQL as reconciliation artifacts; live database remains source of truth.
- Verify live payments trigger/function/ACL and ITN route max duration; plan max-attempt/dead-letter/manual recovery and a more frequent cron.
- No app code, SQL, deployment or config changed during this audit.

### Live payments trigger findings — 2026-11-30

Owner supplied live trigger function definitions:
- `payments_enqueue_paid_outbox` → postgres-owned SECURITY DEFINER `enqueue_paid_payment_outbox()`, fixed search_path public. Enqueues payment_confirmed only when NEW.status='paid' and OLD.status is distinct from paid; ON CONFLICT(payment_id,event_type) DO NOTHING.
- `payments_set_updated_at` → postgres-owned ordinary trigger function updates updated_at.
- `payments_snapshot_fee` → postgres-owned SECURITY DEFINER with fixed search_path. Preserves fee snapshot on status-only updates when amount unchanged and prior percentage exists; otherwise reads platform_settings fee (default 15%, clamped 0–100) and calculates platform_fee/provider_amount.
- This verifies producer-side outbox enqueue. It does not close the worker's missing payment.status check.
- Still need trigger timing/event metadata and live transition_payment definition before altering payment processing.

### Payment trigger timing — 2026-11-30

Live metadata supplied by owner confirms: `payments_enqueue_paid_outbox` is AFTER UPDATE; `payments_set_updated_at` is BEFORE UPDATE; `payments_snapshot_fee` is BEFORE INSERT OR UPDATE. Combined with function definitions, outbox event is enqueued after transition into paid, with unique payment/event deduplication. Fee snapshot and updated_at logic run before write. Producer audit complete; worker still needs its own paid-state check. Next phase: PayFast ITN validation and trusted payment transition call chain.

### PayFast ITN audit — 2026-11-30

Reviewed current branch files `app/api/payfast/notify/route.ts`, `lib/payfast/config.ts`, `lib/payfast/signature.ts`, `lib/payfast/checkout.ts`, `lib/payments.ts`.
Positive controls: merchant ID/signature/amount/server-validation checks; PayFast IP CIDR list matches current official docs; internal payment lookup; duplicate paid handling; authenticated customer-owned pending checkout; server-side signature creation; server-only environment secrets.
Implementation queue:
1. Repair failed-payment retry path: state map supports failed→processing, but checkout only permits pending and ITN only handles pending→processing before processing→paid.
2. Enforce PayFast transaction ID consistency for non-paid states too.
3. Explicit payment-status allowlist before writing ITN metadata or transitions.
4. Limit body bytes/content type, reject duplicate keys, validate required fields/lengths.
5. Use constant-time signature compare.
6. Confirm trusted Vercel request IP header and any upstream proxy; do not accept untrusted client XFF.
7. Require stored currency ZAR (or an explicit supported currency mapping); PayFast ITN example has no currency field.
8. Add fetch timeout and review ITN maxDuration/synchronous outbox call.
9. Validate configured callback URLs as trusted HTTPS origins and minimise personal data passed to PayFast.
10. Establish maintenance owner/process for official PayFast IP ranges.
No implementation, SQL, env, or deployment changes were made.

### PayFast Batch 1 implementation status — 2026-11-30

Owner authorised application edits on `work/security-hardening`.
Commits:
- `lib/payfast/signature.ts`: 48e99e1de3924f61108f53907e4a9ff305ced3d2
- `app/api/payfast/notify/route.ts`: 819be431421738e2c176d6a606768caddfa3cb55, followed by corrective commits 4a631e6c3847252fbc235050af9d49773acd6b40, 7a37a21c1b505941e8972ec095f750a0be1fd5dc, 972e765cc0f1626746e8b884b17a1dc610e2b529.

Implemented: constant-time signature comparison; bounded form body; content-type, duplicate key, parameter count and length checks; UUID/transaction ID formats; COMPLETE/CANCELLED allowlist; ZAR currency; integer-cent amount comparison; 10s PayFast validation timeout; Node runtime/maxDuration; X-Real-IP preference and conservative XFF fallback; failed→processing transition before paid in ITN.

Important remaining blocker: checkout currently allows only pending payments, so customer retry is not fully functional. Need live `transition_payment` function body, payment_events behavior and current retry UX to design attempt-safe retry. Do not clear or replace PayFast references without durable attempt history/correlation. Build/lint/tsc/tests have not been run; changes are GitHub commits only. No DB/config/deployment changes.

### Safe failed-payment retry — design blocker (2026-11-30)

Live `transition_payment` permits failed→processing and inserts payment_events with PayFast reference/payload; it updates payment.payfast_reference but not payfast_payment_id. Checkout currently only accepts pending. ITN writes payfast_payment_id/metadata before transition RPC and now rejects mismatching existing transaction IDs even for failed payments. Do not enable failed checkout or relax mismatch checks without durable attempt correlation. Recommended design: unique server-generated attempt ID created before redirect, immutable payment_attempts record, include attempt ID in signed PayFast custom fields, validate attempt ID and transaction ID in ITN, atomically update payment/event/outbox via trusted RPC. This requires SQL/RPC changes and explicit owner approval. Current failed→processing ITN branch must remain gated by proper attempt correlation before considering retry feature complete.

### Outbox worker paid-state guard — implemented 2026-11-30

Owner-authorised change on work/security-hardening, commit `796c0dfd09c17baec6d8de46eeb92a1b6d5c2755`: worker selects payment status and currency, requires status paid and currency ZAR before booking progression or any payment-confirmed notifications; mismatch fails closed through existing retry handling. Still no dead-letter/max-attempt policy; schema currently only permits pending/processing/processed. Cron remains daily despite retry backoff capped at one hour. Do not alter DB or Vercel schedule without explicit approval.

### Payment attempts proposal — 2026-11-30

Created `project-governance/PAYMENT_ATTEMPTS_DESIGN.md`, commit `fabde9c054500471c2d95661f4e4c7c3ee3ddcc6`. Proposal separates payment from each PayFast attempt, uses server-generated signed custom attempt correlation, authenticated customer begin-attempt RPC, service-role-only atomic ITN application, and preserves attempt history. Not executable SQL and not in active migration chain. Need full live payment_events definition/grants/RLS and reconcile baseline; owner decisions required for expiry window, retry cap, late success handling, custom field and migration approach. No live DB or Vercel changes.

### Owner-approved PayFast retry policy — 2026-11-30

Owner confirmed 30-minute attempt expiry, maximum five attempts per payment, and manual reconciliation for late success on expired/older attempts (no automatic parent-payment paid transition). After five attempts, block customer retries pending support/manual recovery. Recorded in `project-governance/PAYMENT_ATTEMPTS_DESIGN.md`. Still need live payment_events schema/constraints/indexes/RLS/grants before writing an executable migration and atomic attempt/ITN RPC. No live DB changes.

### payment_events grants — 2026-11-30

Owner supplied live grants: authenticated SELECT only; service_role and postgres have SELECT/INSERT/UPDATE/DELETE/REFERENCES/TRIGGER/TRUNCATE. This supports service-role-only event writes. Need RLS enabled/policies because authenticated SELECT exists, plus full columns, constraints and indexes before finalising payment_attempts schema/RPC migration. No DB changes.


### Live payment_events evidence — 2026-11-30

Owner supplied live `public.payment_events` inventory:
- Columns: id UUID PK; payment_id UUID NOT NULL; event_type USER-DEFINED `payment_event_type` NOT NULL; payfast_reference nullable text; payload JSONB NOT NULL default `{}`; created_at timestamptz NOT NULL default now().
- Constraints: payment_id FK to payments(id) ON DELETE RESTRICT; PK id.
- Indexes: PK; payment_id; event_type; created_at DESC.
- RLS: SELECT policy `payment_events_read` for authenticated users checks linked payment customer_id/provider_id or is_admin().
- Grants previously supplied: authenticated SELECT only; service_role/postgres broad privileges.

Security implication: authenticated participants can read all columns on matching event rows, including payload JSONB. Current ITN route writes curated payload fields, but inspect every producer and live transition_payment function before asserting payload safety. Consider private raw payload storage and participant-safe event summaries. Need enum labels for payment_event_type/payment_status, RLS enabled/FORCE RLS state, and full live transition_payment definition. No SQL, grant, policy or application changes have been made for this finding.


### Payment enum/RLS verification — 2026-11-30

Owner supplied live enum values:
- `payment_status`: pending, processing, paid, failed, cancelled, partially_refunded, refunded, disputed, chargeback, chargeback_reversed.
- `payment_event_type`: payment_created, payment_pending, payment_processing, payment_completed, payment_failed, payment_cancelled, refund_requested, refund_completed, partial_refund_completed, dispute_opened, dispute_resolved, chargeback_opened, chargeback_reversed, provider_payout_pending, provider_payout_completed, provider_payout_reversed.
- `payment_events` RLS enabled=true, FORCE RLS=false.

Compared against current `lib/payments.ts` on `work/security-hardening`, both application unions match the live enum labels, and the status-to-event map maps paid to `payment_completed`. No enum mismatch found. RLS enabled without FORCE is not automatically a defect; privileged owners/BYPASSRLS/service-role execution must be reviewed separately. Continue to inspect complete live `transition_payment` and every payload producer because authenticated participants can SELECT all columns on eligible payment_events rows, including JSONB payload. No DB/app changes made.


### Live transition_payment and current ITN call-chain audit — 2026-11-30

Owner supplied full live `transition_payment` body. It is SECURITY DEFINER with fixed `search_path=public`; earlier ACL evidence shows only postgres/service_role EXECUTE. It locks the payment row FOR UPDATE, validates the state transition allowlist, updates status/reference/timestamps, inserts payment_events and returns the payment. Payment update and event insert are atomic within this RPC; paid transition also activates the AFTER UPDATE outbox producer within the same transaction. The transition/event mappings match live enums and `lib/payments.ts`.

Current source inspection:
- `app/api/payfast/notify/route.ts` SHA `4c22d18cdab252720dd334bb21086f0c26d32c05`.
- `lib/payfast/checkout.ts` SHA `423697b1d3484d8ea4902dd92e6539d6484c80ac`.

ITN checks IP, merchant, signature, required fields, PayFast server validation, ZAR currency, amount tolerance and current stored transaction ID. It then directly writes `payfast_payment_id`, `payfast_reference`, and metadata, followed by separate transition RPC calls for processing and paid. Consequently, the full ITN sequence is not atomic: direct reference/metadata updates can persist if a later RPC fails. Concurrent duplicate ITNs can both read pending; after one transitions to processing, the other can fail its stale pending→processing attempt. The row lock protects the database transition itself but does not make the whole HTTP workflow idempotent.

Checkout verifies the signed-in customer owns the payment but only accepts pending status; no attempt record or signed attempt correlation is present. The current ITN route writes curated event payload fields, not the complete raw ITN body, but all producers must be checked because authenticated participants can read all columns/payload for their payment. service_role has UPDATE/DELETE grants on payment_events, so audit immutability is not enforced against privileged service-role operations.

Remediation direction: replace the multi-call ITN mutation with one service-role-only atomic RPC that locks payment and attempt, validates attempt ID/expiry/count, amount/currency/transaction ID, applies state change and writes participant-safe event; paid trigger enqueues outbox in the same transaction. Idempotent duplicate handling and manual reconciliation for late/older attempts are mandatory. No code, SQL, policy, Vercel config or deployment changes made. Build/lint/tsc/tests remain unrun.


### Payment-attempt design refinement and migration baseline — 2026-11-30

Updated `project-governance/PAYMENT_ATTEMPTS_DESIGN.md` (commit `536ba6b93c42b21ca623c994ba7b0d1c8cbc21f0`) with a more detailed proposed schema, lifecycle, locking order, atomic ITN RPC contract, idempotency rules, manual reconciliation handling and migration baseline plan.

Official PayFast ITN documentation says `custom_str1` through `custom_str5` are pass-through string values originally supplied by the receiver and returned in ITN; proposed `custom_str1` will carry the database-generated attempt UUID, included before checkout signature generation. Must still test sandbox pass-through and signature behavior. Citation/reference: https://developers.payfast.co.za/docs/itn-instant-transaction-notification/

Important unresolved business decision: semantics for a cancelled individual once-off checkout attempt. Recommended: cancel_url redirect alone does not change payment state; keep attempt open until verified gateway outcome or 30-minute expiry. If a verified cancellation outcome is supported/received, close only that attempt; set parent payment retryable only if it remains the current attempt and no newer active attempt exists. Obtain owner confirmation before implementation.

Migration blocker confirmed from repository `supabase/migrations/README.md`: ordered migrations define core identity/provider/booking/admin/privacy but do not reconstruct authoritative payments/payment_events/outbox/notifications base schema. Required next evidence: schema-only export from a dedicated reconciled non-production Supabase environment (no production data/secrets), compare all objects against existing migrations and standalone `Supabase/*.sql`, then prove clean-database replay and staging schema parity. No SQL, code, Vercel configuration or database changes.
