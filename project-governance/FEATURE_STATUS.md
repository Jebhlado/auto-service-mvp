# AutoCare Connect — Feature and Readiness Tracker

Last consolidated: 2026-11-22

## Status definitions

- **Existing — verify:** feature is reported in the repository/product; implementation and branch/deployment must be checked.
- **Approved — not verified:** owner approved requirement; no implementation proof recorded here.
- **In progress:** work is actively underway.
- **Outstanding:** not yet evidenced as complete.
- **Blocked:** do not proceed until prerequisite/evidence/approval exists.

This is a governance tracker, not a claim that the application is production-ready.

## 1. Existing product capabilities to preserve and audit

| Area | Known existing capability | Status / next verification |
|---|---|---|
| App foundation | Next.js App Router, React, TypeScript, Supabase, Vercel | Existing — verify deployed commit/config |
| Authentication | Customer/provider sign-up/login, sign-out and role-based routes | Existing — security audit in progress |
| Provider management | Provider onboarding/profile and admin approval | Existing — verify role/approval enforcement |
| Provider discovery | Search and public provider profile pages | Existing — privacy/security audit in progress |
| Booking | Customer booking and provider accept/reject workflow | Existing — verify complete state machine |
| Quotes | Provider quote and customer quote response | Existing — verify amount/ownership/state rules |
| PayFast | Checkout/ITN/payment return integration | Existing — end-to-end sandbox verification outstanding |
| Payment outbox | Outbox processing and scheduled Vercel endpoint | Existing — RPC parity, retries, monitoring outstanding |
| Notifications | Email/in-app notification helpers | Existing — delivery/idempotency/retry verification |
| Customer reviews | Review flow exists | Existing — moderation/eligibility/security verification |
| Admin settings | Admin settings implementation exists on a development branch | Existing — verify branch/deployment before reuse |
| Customer introduction | Customer introduction page exists | Existing — preserve; add dashboard How it works access |
| Shared UI | Shared layout/header/footer components exist in some branches | Existing — inspect exact branch; footer content incomplete |

## 2. Owner-approved features and requirements

| Feature | Status | Notes |
|---|---|---|
| Gauteng/Ekurhuleni initial coverage | Approved — not verified | Only genuine provider coverage should appear |
| Three initial categories | Approved — not verified | General Mechanics, Auto Electricians, Panel Beaters |
| Database-driven categories/locations | Approved — not verified | Plan for all nine provinces, later Africa |
| Provider verification and workshop assessment | Approved — not verified | Develop standard; independent automotive professional validation |
| Mandatory provider agreement and training | Approved — not verified | Eight modules and recorded acceptance/completion |
| Provider schedules/capacity/no double-booking | Approved — not verified | Africa/Johannesburg, server-enforced |
| 24-hour provider response/auto-expiry | Approved — not verified | Server-side enforcement |
| Quotes and post-approval payment | Existing/approved — verify | Include fees, estimate and warranty |
| Customer policy acceptance | Approved — not verified | Explicit, unticked, versioned and timestamped |
| Vehicle pre-work inspection | Approved — not verified | Separate booking images from inspection evidence |
| Rescheduling and cancellation history | Approved — not verified | Mutual acceptance for reschedule |
| 24h/2h reminders | Approved — not verified | Email + in-app, idempotent, no stale reminders |
| Booking chat and PDF attachments | Approved — not verified | Preserve full booking conversation |
| Customer/provider reviews | Existing/approved — verify | Completed verified bookings only |
| Support Centre | Approved — not verified | Tickets, statuses, assignment, evidence, notifications |
| Maintenance mode | Approved — not verified | Existing bookings and PayFast processing remain safe |
| Account deletion and data export | Approved — not verified | Legal retention and identity checks |
| Provider shareable profiles/marketing kit | Approved — not verified | QR, WhatsApp/social assets, analytics |
| FAQ/automotive education centre | Approved — not verified | Editorial approval and SEO |
| Promotions/referrals | Approved — not verified | No reward at initial launch; discount funding explicit |
| Storage archive and R2 | Approved direction — verify | 90-day archive trigger, not deletion; cost/POPIA review |
| Three-layer backup | Approved — not verified | Restore drills required |
| Monitoring and incident management | Approved — not verified | Health, payments, bookings, security, backup, cost |
| Business continuity/disaster recovery | Approved — not verified | Owner absence, outages, payment/database/security failure |
| AutoCare Compliance AI Agent | Future approved direction | Research/remind/prepare; no filing/payment/legal decisions without approval |

## 3. Security work

Owner approved all 25 security requirements across five batches. Security assessment and third-party assessment are already underway according to the owner. The active approach includes deliberate attempts to break/bypass the application in a controlled test environment.

| Workstream | Status | Evidence required |
|---|---|---|
| Authentication/session/password controls | In progress / verify | Auth settings, recovery tests, session revocation tests |
| RLS and data separation | In progress | Policies, grants, direct API tests across roles |
| Server-side authorization | In progress | Route/action inventory and negative tests |
| Sensitive data encryption/key lifecycle | Approved — not verified | Key storage/rotation/recovery design and tests |
| API validation/rate limits | Approved — not verified | Endpoint inventory and abuse tests |
| Upload validation/malware scanning | Approved — not verified | File signature/size/type/quarantine/scan tests |
| Payment fraud/idempotency | In progress | Duplicate, mismatch, replay and concurrent-worker tests |
| Admin audit logging | Approved — not verified | Read/download/action audit evidence |
| WAF/DDoS and browser headers | Approved — implementation verification outstanding | Vercel/Cloudflare configuration and header tests |
| CSRF/origin/CORS | Awaiting questionnaire answer / verification | Negative cross-origin and CSRF tests |
| Database/network restrictions | Awaiting questionnaire answer / verification | Privilege and network configuration review |
| CI/CD security checks | Awaiting questionnaire answer / verification | Pipeline evidence; critical findings block deployment |
| Incident response | Awaiting questionnaire answer / verification | Documented exercise/tabletop evidence |
| Independent penetration test | Awaiting questionnaire answer / verification | Findings, severity, remediation and retest report |
| Supplier assessments | In progress | PayFast, Supabase, Vercel, email, storage, WhatsApp |
| Responsible disclosure | Awaiting questionnaire answer / verification | Public security contact and policy |

## 4. Launch readiness gates

All gates require evidence against the exact candidate release commit and production configuration.

### Technical gate
- [ ] Production schema, grants, RLS, triggers, indexes and RPCs reconciled.
- [ ] Ordered migrations rebuild an empty disposable database.
- [ ] Live schema differences documented and reconciled safely.
- [ ] All customer/provider/admin/anonymous direct API authorization tests pass.
- [ ] Booking lifecycle and concurrency tests pass.
- [ ] PayFast sandbox tests pass: signature, merchant, amount, server validation, duplicates, out-of-order notifications, retries and reconciliation.
- [ ] Payment outbox retry/dead-letter/monitoring verified.
- [ ] `npm ci`, lint, `npx tsc --noEmit`, build and test suites pass on same commit.
- [ ] Playwright end-to-end flows pass.
- [ ] Vercel preview/production environment separation verified.
- [ ] Error monitoring, structured logs, alerts and correlation IDs operational.
- [ ] Backup restoration to non-production demonstrated.
- [ ] Security assessment critical/high findings remediated and retested.
- [ ] Mobile widths, accessibility and Lighthouse/performance gates reviewed.
- [ ] File storage, archive, retrieval and retention controls tested.

### Business/legal gate
- [ ] Company registered and ownership/IP arrangements documented.
- [ ] PayFast merchant and business bank arrangements completed.
- [ ] Accountant review completed.
- [ ] South African legal review completed.
- [ ] Privacy/Terms/Cookie/PAIA and other required documents approved.
- [ ] Provider Agreement and customer protection/warranty policy approved.
- [ ] Refund/cancellation/dispute policy approved.
- [ ] Provider verification/training standard validated.
- [ ] Insurance requirements and supplier/processor terms reviewed.
- [ ] Support Centre, escalation and incident response staffed/tested.
- [ ] Data export/deletion and retention/legal-hold processes tested.
- [ ] Business continuity/disaster recovery and emergency admin access tested.

### Go-live gate
- [ ] Technical gate passed.
- [ ] Business/legal gate passed.
- [ ] Owner explicitly approves go-live.
- [ ] Monitoring, support, rollback and customer communication ready.

Critical security, payment, privacy or data-integrity defects block launch.

## 5. Marketing — priority 2

Marketing execution begins immediately after application launch readiness. Build Gauteng/Ekurhuleni launch plan with channel strategy, budget, content calendar, provider recruitment, customer acquisition, community/workshop partnerships, WhatsApp Business, social, Google Business Profile/local SEO, referrals and promotions. Track CAC, provider acquisition, completed bookings and commission.

## 6. Production readiness tracker

| Requirement | Status |
|---|---|
| Mobile testing completed | Outstanding evidence |
| Lighthouse/performance review | Outstanding evidence |
| Security review | In progress |
| Independent penetration test and retest | Approved; active testing underway |
| Error monitoring/logging | Outstanding evidence |
| Backups verified by restore drill | Outstanding evidence |
| Account deletion | Approved; implementation/test evidence outstanding |
| Data export | Approved; implementation/test evidence outstanding |
| MFA for admin/provider | Approved direction; configuration/evidence outstanding |
| Disaster recovery plan and test | Approved; evidence outstanding |
| POPIA/PAIA legal review | Outstanding |
| Customer support operations | Approved; implementation/evidence outstanding |
| Owner go-live sign-off | Outstanding |

## 7. Active security audit — 2026-11-30

The owner approved proceeding with the three security priorities in this order: booking security, PayFast hardening, then payment outbox integrity. This is an audit/remediation plan; no application or database changes are recorded as completed.

| Workstream | Current evidence | Status / next step |
|---|---|---|
| Booking table grants/RLS | Live grants and policies supplied by owner; authenticated has broad INSERT/SELECT/UPDATE privileges across booking columns | High priority — map constraints, triggers, defaults and exact effective role access |
| Booking application write paths | Customer, provider, admin and outbox direct writes inspected on `work/security-hardening` | In progress — build field-permission/state-transition matrix |
| Duplicate booking creation path | Two server actions found in `app/provider/actions.ts` and `app/providers/[providerId]/actions.ts` | Verification required — trace callers before retiring legacy code |
| Admin booking transitions | Direct authenticated-client updates found for several admin transitions | Include in RPC/permission design |
| PayFast hardening | Prior ITN controls exist; current detailed code/live proxy and IP validation not yet re-audited in this workstream | Next after booking security |
| Payment outbox integrity | Existing claim-token/retry worker inspected; payment status, RPC parity and delivery failure windows still need verification | Third priority |
| Database migration | Live schema and migration history are known to differ | Blocked — no SQL until baseline and dependencies reconciled and owner approves |

**Current stage:** booking workflow specification. No migration has been applied, no code has been modified, and no build/test result is claimed.

### Booking schema evidence update — 2026-11-30

The owner supplied the live `public.bookings` column/type/nullability/default inventory. It confirms booking ownership, customer inputs, provider notes, quote fields and workflow timestamps are all stored on the same row. Defaults include generated UUID, initial `pending` status, creation timestamp, initial `pending` quote status, ZAR currency and zero callout fee.

The inventory is useful for defining field ownership, but the constraints and trigger outputs were not included. Database enforcement remains unverified; the booking security migration remains blocked pending those results and function dependency review.

The owner supplied live booking constraint output on 2026-11-30. Confirmed: status CHECK allows `pending`, `confirmed`, `in_progress`, `completed`, `closed`, `rejected`, `cancelled`; customer/provider foreign keys cascade on delete; booking ID is the primary key. This validates status values, not transition authority or transition sequencing. No quote-status CHECK was shown. Trigger inventory remains outstanding.

Booking trigger inventory received 2026-11-30: the owner's query against `information_schema.triggers` returned no rows for `public.bookings`. No booking triggers are evidenced by this query. Timestamp, audit and transition enforcement therefore remain unverified and must be mapped through functions/application code before remediation.

### Quote approval RPC review — 2026-11-30

Owner supplied the live definition of `approve_quote_and_create_payment(uuid)`. Positive controls include customer ownership via `auth.uid()`, booking row lock, confirmed-booking requirement, positive amount check, server-side commission calculation, existing payment amount mismatch rejection, and quote approval without prematurely starting the job.

Hardening items identified: NULL quote-status bypass risk from `NOT IN`; existing-payment reuse validates amount only; unique payment-per-booking and RPC EXECUTE/return-column permissions need verification; fee-setting cast/allowed range needs review. Function owner, ACL, payment constraints and dependencies remain unverified. No SQL or code changes made.

Payment schema evidence update — 2026-11-30: owner supplied the live `public.payments` column inventory. It confirms payment identity/ownership, ZAR currency, monetary split fields, payment status enum, PayFast references, lifecycle timestamps, metadata and commission snapshot fields. The output does not establish uniqueness on `booking_id`, foreign keys, amount constraints, enum values, table grants/RLS or quote-approval function permissions. Those checks remain outstanding.

Payment integrity evidence update — 2026-11-30:
- Live `payments` constraints confirm UNIQUE(`booking_id`), positive payment amount, non-negative platform/provider amounts, fee-plus-provider equality, and refunded amount bounds.
- Payment booking/customer/provider foreign keys use ON DELETE RESTRICT.
- Live `approve_quote_and_create_payment(uuid)` is owned by `postgres`, SECURITY DEFINER, with EXECUTE granted to `authenticated` and `service_role`; PUBLIC EXECUTE was not shown in the returned ACL.
- One-payment-per-booking uniqueness is database-enforced. Existing-payment identity/currency/fee/status consistency and the previously identified NULL quote-status condition still require review.

Payment transition RPC ACL update — 2026-11-30: owner supplied live ACL showing `transition_payment` is owned by postgres, SECURITY DEFINER, and executable only by postgres and `service_role`. No authenticated/anon/PUBLIC EXECUTE grant was shown. Direct invocation by ordinary authenticated users is therefore blocked by the reported function ACL. Continue verifying service-role call sites, server-only secret handling, enum parity and outbox RPCs.

Payment outbox RPC review — 2026-11-30: live claim/complete/retry functions are SECURITY DEFINER with fixed public search_path. Claim uses SKIP LOCKED, increments attempts, assigns a new claim token and a 10-minute lease; complete/retry require the current token; retry truncates error text. Critical gap to resolve: claim function does not check associated payment status is paid, and prior worker code review found no paid-status check before progressing booking. Maximum retry/dead-letter policy, ACLs, table constraints/indexes, lease duration and worker execution limits remain to verify.

Payment outbox ACL/index evidence update — 2026-11-30:
- All three outbox RPCs are postgres-owned SECURITY DEFINER functions with EXECUTE granted to postgres and service_role only; no authenticated/anon/PUBLIC grant was shown.
- Confirmed indexes: claim partial index on available_at/created_at for pending/processing, pending partial index on available_at/created_at for status not processed, unique payment_id/event_type index, and primary key index.
- The requested constraints query result was not included in the owner's response; CHECK/FK constraints remain unverified. Review index overlap with query plans before changing indexes.
- Paid-state enforcement, retry cap/dead-letter, lease/runtime fit and worker call paths remain outstanding.

Payment outbox constraint evidence — 2026-11-30: live constraints confirm status is restricted to pending/processing/processed; payment_id references payments(id) ON DELETE CASCADE; primary key on outbox ID; UNIQUE(payment_id,event_type). No maximum-attempt constraint was shown. Payment deletion cascades to outbox records, which must be considered in financial/audit retention. Paid-state enforcement, retry/dead-letter policy, producer review and table RLS/grants remain outstanding.

Outbox application/producer audit — 2026-11-30:
- Worker source confirms it does not select/check payment.status before progressing a confirmed booking to in_progress.
- Worker does conditional booking status update, uses claim token for completion/retry, and idempotency keys for customer/provider notifications.
- Exponential retry delay is capped at one hour, but there is no maximum-attempt/dead-letter policy in the worker.
- Vercel cron has maxDuration 60 seconds and runs once daily at 03:00. ITN also invokes worker synchronously. Daily cron is too infrequent for 30-second-to-one-hour retry delays.
- Checked-in PaymentProcessingOutbox SQL shows payment AFTER UPDATE trigger enqueues only when status transitions into paid; claim ownership SQL shows 10-minute lease. Live owner-provided RPC definition confirms 10-minute lease. Base SQL file has older 2-minute value and is not current proof.
- Next: verify live payments trigger/function/ACL, then design paid guard, retry exhaustion handling, and suitable cron frequency. No app or DB changes made.

Live payment trigger verification — 2026-11-30:
- Confirmed live `payments_enqueue_paid_outbox` calls SECURITY DEFINER `enqueue_paid_payment_outbox()`, owned by postgres with fixed search_path public. It inserts a payment_confirmed outbox event only on transition into paid and deduplicates with ON CONFLICT DO NOTHING.
- Timestamp and fee snapshot triggers/functions also identified. Fee snapshot preserves the existing snapshot on status-only updates where amount is unchanged and a previous percentage exists; otherwise uses configured fee percentage with default 15%, clamped to 0–100.
- Producer-side enqueue invariant confirmed. Worker still needs its own explicit payment.status === paid check before booking progression and notifications.
- Trigger timing/event metadata not present in supplied output and remains to be confirmed.

Outbox producer trigger audit completed — 2026-11-30: live metadata confirms enqueue trigger is AFTER UPDATE; updated_at trigger is BEFORE UPDATE; fee snapshot trigger is BEFORE INSERT OR UPDATE. Combined with live function definitions, outbox enqueue occurs only on transition into paid and deduplicates by payment/event. Worker still needs independent paid-state validation. Next audit phase is PayFast ITN and trusted transition caller chain.

### PayFast ITN audit — 2026-11-30

Read-only review of ITN, signature, configuration, checkout and payment state-machine files:
- Positive: merchant ID, signature, amount tolerance, PayFast server validation, documented source IP CIDRs, internal payment lookup, duplicate paid ITN handling, customer-owned pending checkout and server-side checkout signing.
- High-priority bug: failed → processing is supported by state machine, but checkout only allows pending and ITN COMPLETE only promotes pending → processing before attempting processing → paid. A successful retry from failed can be rejected.
- Other fixes: enforce PayFast transaction ID consistency for all states; allowlist current payment states before metadata update; bound body size/content type/field lengths and reject duplicate parameters; use constant-time signature comparison; validate stored ZAR currency; verify trusted Vercel IP header/deployment topology; add network timeout and route duration controls; validate HTTPS callback URLs; document PayFast IP list maintenance.
- No code/SQL/config changes made. Implementation sequencing required.

### PayFast Batch 1 — implementation in progress (2026-11-30)

Owner authorised application changes on `work/security-hardening`.
Implemented:
- constant-time signature verification with strict 32-hex signature shape;
- bounded form-body reading (64 KiB), content-type validation, duplicate parameter rejection and field/count limits;
- format validation for payment UUID and PayFast transaction ID;
- strict COMPLETE/CANCELLED notification status allowlist;
- integer-cent amount comparison with one-cent tolerance and ZAR currency check;
- PayFast validation fetch timeout of 10 seconds;
- explicit Node runtime and 60-second route duration;
- Vercel client IP extraction prefers X-Real-IP and only accepts single-value XFF fallback;
- ITN state transition now attempts failed → processing → paid when receiving a valid COMPLETE for a failed payment.

Not complete: checkout still rejects failed payments; live transition_payment function body/event semantics and PayFast attempt correlation must be reviewed before safely enabling customer retry. No build, lint, tsc or tests have been run; no database or deployment changes.

PayFast retry design update — 2026-11-30:
- Live transition_payment allows failed→processing and records a payment event/reference, but does not update payfast_payment_id.
- Checkout remains pending-only. ITN now rejects any different transaction ID if payfast_payment_id is already set, including failed payments.
- Safe retry cannot be enabled by simply allowing failed status or relaxing ID matching. A durable attempt correlation mechanism is required before checkout retry can be enabled. Likely DB migration/RPC plus immutable attempt records and signed custom attempt ID in PayFast fields.
- ITN currently writes payfast_payment_id/metadata before transition RPC; move this into an atomic validated transition RPC in a future DB-authorised change.

Outbox worker paid-state guard implemented — 2026-11-30:
- `lib/payment-outbox.ts` now loads payment status and currency and blocks all booking progression/notifications unless payment is `paid` and currency is `ZAR`.
- Invalid state fails closed and uses existing retry flow.
- Commit: `796c0dfd09c17baec6d8de46eeb92a1b6d5c2755`.
- No maximum attempts/dead-letter policy yet; daily cron remains mismatched with one-hour retry backoff. SQL and Vercel schedule changes not made.

Payment-attempt architecture proposal — 2026-11-30:
- `project-governance/PAYMENT_ATTEMPTS_DESIGN.md` created (commit `fabde9c054500471c2d95661f4e4c7c3ee3ddcc6`).
- Defines `payment_attempts`, customer-owned begin-attempt RPC, service-role-only atomic ITN RPC, signed custom attempt ID, attempt lifecycle, expiry/retry controls, and regression tests.
- Design only. No executable SQL or active migration added because the repository migration chain does not yet define the authoritative payments base schema. Await full payment_events schema and owner approval of policy choices.

Payment attempt policy — owner-approved 2026-11-30:
- attempt expiry: 30 minutes;
- maximum attempts per payment: 5;
- late success on expired/older attempt: manual reconciliation; never automatically mark parent payment paid;
- attempt cap exhaustion: block further checkout and require support/manual recovery.
Recorded in `PAYMENT_ATTEMPTS_DESIGN.md`. Implementation pending live payment_events schema reconciliation and migration review.

payment_events grants evidence — 2026-11-30: authenticated has SELECT only; service_role and postgres have full listed table privileges. Direct event writes by authenticated clients are not granted. RLS SELECT exposure still needs policy review; columns, constraints and indexes remain outstanding before migration design is final.


### payment_events schema and access review — 2026-11-30

Owner supplied live `payment_events` columns, constraints, indexes and RLS policy. The table has required payment_id/event_type/payload, optional PayFast reference, timestamp, payment FK ON DELETE RESTRICT, and indexes for payment_id, event_type and created_at DESC. Authenticated users have SELECT only and the SELECT policy permits customers/providers on the linked payment plus admins. Service_role/postgres have broader privileges.

**Review finding:** the row policy does not restrict columns; participants can read the entire JSONB payload. Audit all event producers and live RPC payload construction before deciding whether the payload is safe for participant exposure. Enum labels and complete transition RPC review remain outstanding. No database changes made.


Payment enum and RLS mode verification — 2026-11-30:
- Live `payment_status` enum values match `PaymentStatus` in `lib/payments.ts`.
- Live `payment_event_type` values match the application's `PaymentEventType` union; paid maps to `payment_completed`.
- `payment_events` RLS is enabled and FORCE RLS is false.
- No enum parity defect found. FORCE RLS is not automatically required; verify privileged function ownership/ACL and execution semantics.
- Remaining: inspect complete live `transition_payment` function and all event payload producers for participant-visible sensitive content. No database changes.


### Live transition_payment and ITN boundary review — 2026-11-30

Live RPC review:
- SECURITY DEFINER, fixed `search_path=public`, execution ACL previously supplied as postgres/service_role only.
- Locks payment row FOR UPDATE, validates state transition, updates status/reference/timestamps and inserts payment_events in one transaction.
- Paid transition invokes existing AFTER UPDATE outbox trigger in that same transaction.
- State/event mapping matches the live enums and application `lib/payments.ts`.

Current ITN route and checkout source reviewed:
- ITN validates source, merchant, signature, PayFast server validation, ZAR and amount before database transition.
- It writes payment transaction ID/reference/metadata directly before the transition RPC, then invokes processing and paid transitions as separate RPC calls. Thus the complete ITN workflow is not atomic.
- Duplicate concurrent notifications can race: both read pending; one transitions to processing, the other may fail trying the now-invalid pending→processing transition. Row locking prevents simultaneous state mutation but does not make the route's multi-call sequence idempotent.
- Checkout remains customer-owned and pending-only; no attempt correlation exists.
- Current ITN event payload is curated rather than the complete raw notification, but all other producers still require review because payment participants can read the entire payload JSONB.
- service_role can UPDATE/DELETE payment_events; event immutability is not enforced against that privileged role.

Next design: one atomic, idempotent, service-role-only ITN RPC that validates attempt identity, expiry, retry cap, amount, currency and transaction ID, updates payment/attempt/event consistently, and preserves late-success manual reconciliation. No code or DB changes made. Build/test validation remains outstanding.


### Payment-attempt design refinement — 2026-11-30

The proposed design has been expanded in `PAYMENT_ATTEMPTS_DESIGN.md` (commit `536ba6b93c42b21ca623c994ba7b0d1c8cbc21f0`). It now specifies attempt snapshots, five-attempt cap, one active attempt, 30-minute expiry, lock ordering, stale/late ITN manual review, duplicate idempotency, an atomic service-role ITN RPC, and a schema-baseline reconciliation route.

PayFast official ITN documentation confirms `custom_str1`–`custom_str5` are pass-through string fields returned in the ITN; `custom_str1` is proposed for the server-generated attempt UUID. Sandbox round-trip and signature verification remain required before production reliance. Source: https://developers.payfast.co.za/docs/itn-instant-transaction-notification/

**Owner decision still required:** how to treat cancellation of an individual one-time checkout attempt. Recommended default: browser cancel_url is presentation only; leave the attempt active until explicit ITN outcome or 30-minute expiry. If a verified gateway cancellation outcome is received for the current attempt, close only that attempt and make the parent payment retryable only when no newer active attempt exists. Confirm before implementation.

Migration baseline remains blocked: the ordered chain does not reconstruct payments, payment_events, notifications and all payment dependencies. Need authoritative schema-only export from a reconciled non-production environment, then clean-database replay and staging schema diff. No SQL or application code changes made.


## 8. Additional approved experience scope — 2026-12-13

The owner has approved including the following customer/provider experience work in the revised execution plan. These are planning approvals, not evidence of implementation. See [PROJECT_EXECUTION_PLAN.md](PROJECT_EXECUTION_PLAN.md) for the phased backlog, acceptance criteria, safeguards and schedule.

| ID | Feature | Priority | Status / notes |
|---|---|---|---|
| FEAT-008 | Live job sentiment: customer selects Happy, Neutral or Sad while booking is In Progress, can update the selection, and may optionally request support. Provider sees the latest status for their own booking only. | P1 | Approved for planning; design, privacy review, schema and tests outstanding. |
| FEAT-002/003 | Six provider verification photos: three completed-job and three workshop/premises photos, separate from private identity/address/qualification documents; manual admin review. | P1 | Previously owner-approved; implementation and moderation workflow unverified. |
| FEAT-004/005 | Public provider portfolio/gallery and enhanced provider profile, with approved/published images only. | P1 | Approved for planning; implementation unverified. |
| FEAT-016 | Customer favourite/bookmark providers. | P1 | Approved for planning; implementation unverified. |
| FEAT-017 | Improve existing provider search/filtering with pagination and useful discovery controls. | P1 | Approved for planning; audit existing implementation before changes. |
| FEAT-018 | Responsive global footer with trust, discovery, help and legal links. | P1 | Approved for planning; inspect existing shared components before rebuilding. |
| FEAT-019 | FAQ and automotive education centre with editorial approval. | P1 | Approved for planning; implementation unverified. |
| FEAT-020 | Support Centre with booking-linked tickets, evidence, assignment, history and escalation. | P1 | Previously approved; implementation unverified. |
| FEAT-021 | Persistent How it works access; preserve existing customer introduction page. | P1 | Previously approved; implementation unverified. |

The revised execution plan fixes the start date at **14 December 2026**, preserves the owner's **21-hour weekly commitment**, and extends the planned delivery window from 14 to 16 weeks (target 4 April 2027), with a separate two-week contingency (5–18 April 2027). This is a forecast, not a guaranteed launch date.

Launch scope exclusions remain unchanged: PayFast only; email and in-app notifications only; SMS deferred; push excluded unless separately approved; cash and additional payment gateways deferred; video attachments deferred.
