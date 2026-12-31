# AutoCare Connect — Project Review and Production Readiness Tracker

Last consolidated: 2026-12-28  
Repository: `Jebhlado/auto-service-mvp`  
Tracking branch: `work/security-hardening`

## Purpose and authority

This is the canonical cross-workstream review backlog for determining whether AutoCare Connect is safe and ready for a controlled South African launch.

It consolidates known audit findings, owner-approved requirements, unresolved decisions, implementation tasks and the evidence required to close each item. It does not assert that an item is complete merely because a design exists or a code change was committed.

Use this file as the single source of truth for project-wide review status. Keep detailed technical designs in their dedicated documents and link them here. Update this tracker when evidence changes. `FEATURE_STATUS.md` remains the feature inventory and launch-gate summary; this file owns the detailed remediation and verification queue.

**Change controls**
- Current authorised working branch: `work/security-hardening`. Re-check Git state before any write.
- Do not create branches or alter `main`/`integration`.
- No production database SQL, migrations, Supabase project linking, Vercel configuration changes, deployment, merge, push, reset, rebase, stash or destructive Git action without explicit owner approval.
- Application edits on the authorised working branch are permitted only within the scope the owner has approved.
- Do not claim lint, TypeScript, build, test, security or deployment success without actual execution against the exact candidate commit.
- Treat the linked Supabase project as production unless independently proven otherwise. Never use it for schema export or migration experiments.

## Status definitions

- **Confirmed finding** — supported by inspected source or owner-supplied live/local output.
- **In progress** — audit or implementation work has started; closure evidence is outstanding.
- **Blocked** — a prerequisite, environment or explicit approval is missing.
- **Approved / not implemented** — owner approved the requirement or design, but implementation is not evidenced.
- **Verify** — feature or control is believed to exist; inspect exact code/configuration and test it.
- **Outstanding** — no adequate implementation or verification evidence is recorded.
- **Closed** — acceptance evidence is recorded against a named commit/environment and relevant test results.

Severity:
- **P0 — launch blocker:** credible risk of unauthorised access, financial/data integrity failure, or inability to recover critical data.
- **P1 — high:** important security, workflow, compliance or operational gap; must close before public launch unless documented risk acceptance is approved.
- **P2 — medium:** required operational/quality improvement; close before launch where it affects customer safety, privacy, reliability or support.
- **P3 — later:** explicitly deferred or post-launch enhancement.

## Executive status — 2026-12-02

The product is an existing MVP, not a greenfield build. The repository contains core application code and governance records, and historical sandbox checkout work has been performed. Current evidence does **not** establish production readiness.

Known high-priority blockers:
1. The ordered Supabase migration chain does not reconstruct the complete live schema, particularly payments, payment events, outbox and notifications. Clean-database reproducibility is blocked.
2. Live database security findings and local Supabase findings must remain separately labelled. Broad table/default grants were confirmed in the local Docker database; do not assume production has identical ACLs.
3. Booking write permissions and state transitions need a complete field-ownership/caller map before safe narrowing.
4. PayFast ITN has useful validation controls, but the full request mutation path was found to be non-atomic and duplicate/concurrent notifications need durable attempt correlation.
5. Safe retry requires payment-attempt history and atomic ITN processing; the design is documented but not implemented.
6. The outbox worker now checks paid status and ZAR currency on the authorised branch, but retry exhaustion/dead-letter/manual recovery and cron cadence remain open.
7. Full test evidence (lint, TypeScript, build, automated workflows, security, accessibility, mobile and performance) is not recorded for the candidate release.
8. Production operations, backup restoration, monitoring, incident response, legal/business readiness and owner go-live approval remain unproven.

Historical sandbox checkout success is not equivalent to a verified end-to-end lifecycle. Current ITN code exists, but the full payment lifecycle has not been evidenced as production-ready.

## A. Database baseline and security

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| DB-001 | P0 | Blocked | Reconstruct the authoritative schema baseline. Repository migrations currently cover core identity/provider/booking/admin/privacy objects but do not fully reconstruct payments, payment_events, outbox, notifications and dependent functions. | Obtain schema-only export from a dedicated non-production project whose schema is reconciled against production; exclude data/secrets. Inventory extensions, enums, tables, constraints, indexes, RLS, policies, grants, functions, triggers and relevant Storage policies. Compare with ordered migrations and legacy `Supabase/*.sql`; classify authoritative/obsolete/duplicate/environment-specific. Prove clean disposable DB replay and staging schema parity. |
| DB-002 | P0 | In progress | Complete effective privilege audit for every exposed schema/table/sequence/function, including inherited role membership, PUBLIC grants, default privileges and PostgreSQL 17 ACL privilege `m` (MAINTAIN). | Record production and non-production evidence separately. Include owner, ACL, RLS/FORCE RLS, policies, grants, default ACLs, SECURITY DEFINER status, fixed search_path and function EXECUTE grants. No assumptions based on local-only output. |
| DB-003 | P0 | Confirmed finding — local only | Local Docker Supabase showed broad anon/authenticated/service_role table ACLs on the five core tables and broad default privileges for postgres/supabase_admin. | Compare against a reconciled non-production baseline and production evidence. Design least-privilege grants and safe default privileges without damaging Supabase-managed objects. Apply only after dependency mapping, disposable replay and explicit SQL approval. |
| DB-004 | P1 | Verify | Review schema USAGE/CREATE privileges and role membership. Local core schema showed USAGE for API roles and CREATE only for postgres. | Verify all exposed schemas and role memberships in production and staging; preserve required Supabase platform behaviour while ensuring API roles cannot create objects or inherit unintended privileges. |
| DB-005 | P0 | In progress | Booking table field-level write security. Live audit showed broad authenticated INSERT/UPDATE table/column privileges; RLS row ownership alone does not protect server-owned fields. | Build field ownership matrix for customer/provider/admin/payment worker. Map all server actions, route handlers, RPCs, triggers, defaults and direct PostgREST callers. Implement narrow RPC/column grants only after caller mapping. Test direct API attempts and concurrent transitions across roles. |
| DB-006 | P1 | Verify | Review RLS and policies across all tables/views exposed through Supabase APIs, including public provider profile privacy and participant-visible payment events. | Negative tests for anon/customer/provider/admin/service_role. Verify explicit select lists/public-safe views and that event JSON payloads contain no private or unnecessary data. |
| DB-007 | P1 | Verify | Review SECURITY DEFINER functions and trigger functions for fixed search_path, fully qualified references, argument validation, owner/ACL and safe execution context. | Inventory every function and trigger. Remove unnecessary PUBLIC/anon EXECUTE only after confirming trigger and application dependencies. Test intended callers and denied callers. |
| DB-008 | P1 | Outstanding | Review indexes and expensive queries from real query plans, including possible outbox index overlap. | Capture representative EXPLAIN (ANALYZE, BUFFERS) in non-production with synthetic data. Add/drop indexes only with measured evidence and migration review. |
| DB-009 | P1 | Blocked | Establish safe migration deployment and rollback/recovery procedure. | Clean replay, schema diff, backup and restore rehearsal, staged migration, lock/runtime impact review, explicit owner approval and documented rollback/forward-fix plan before production change. |

## B. Booking and marketplace workflows

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| BOOK-001 | P0 | In progress | Complete booking state machine and field ownership specification. Live status CHECK values are known; booking trigger query returned no rows. This does not prove transition authority is safe. | Document every state, allowed transition, actor, field, precondition, side effect and audit event. Map all UI/server/RPC/outbox paths. Confirm quote-status constraints and all live functions. |
| BOOK-002 | P0 | In progress | Audit duplicate booking creation paths. Two server actions were previously identified in `app/provider/actions.ts` and `app/providers/[providerId]/actions.ts`. | Trace imports/callers and deployed route usage. Retire or consolidate only after proving no active caller depends on the legacy path. Add duplicate/concurrency tests. |
| BOOK-003 | P0 | Verify | Harden quote approval and payment creation RPC. Existing evidence: customer ownership check, booking lock, confirmed-booking requirement, positive amount, server-side commission, unique payment per booking. Potential NULL quote-status bypass and incomplete existing-payment consistency checks remain. | Explicit non-NULL allowlist; verify currency, customer/provider, fee snapshot, amount, status and quote revision on existing payment; verify fee setting range/cast, RPC ACL/return columns and atomicity. |
| BOOK-004 | P1 | Outstanding | Verify provider acceptance/rejection, quote creation/revision, customer quote approval/rejection, reschedule, cancellation and expiry semantics. | Server-authoritative transitions, ownership, time zone, concurrency and audit history tests. |
| BOOK-005 | P1 | Approved / not implemented | Provider availability, capacity and no-double-booking enforcement; 24-hour provider response/auto-expiry. | Verify database/server enforcement, Africa/Johannesburg handling, race-condition tests and reminder invalidation. |
| BOOK-006 | P1 | Verify | Review booking chat, attachments, inspection evidence, completion confirmation and reviews. | Booking-scoped authorization; private storage; upload validation/scanning; customer acknowledgement/dispute; review only for eligible completed bookings. |
| BOOK-007 | P1 | Approved / not implemented | Customer Protection/Workmanship Warranty acceptance, versioning and evidence. | Explicit unticked acceptance, policy version, timestamp and actor stored; legal review of policy and workflow. |
| BOOK-008 | P1 | Outstanding | Support Centre, dispute and escalation workflows. | Ticket ownership, private evidence, status history, assignment, notifications, response targets and admin audit tests. |

## C. Payments, PayFast and financial integrity

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| PAY-001 | P0 | In progress | Implement durable payment-attempt model and safe retry. Owner-approved rules: 30-minute expiry, max five attempts, late success on expired/older attempt goes to manual reconciliation, no automatic parent-paid transition; after five attempts require support. Individual cancel_url redirect is navigation only; verified cancellation closes only its attempt. | Follow `PAYMENT_ATTEMPTS_DESIGN.md`. Requires DB-001 baseline, verified PayFast custom_str1 round-trip/signature test, all event producers/callers mapped, staging and explicit SQL approval. |
| PAY-002 | P0 | Confirmed finding | Make PayFast ITN processing atomic and idempotent. Current route previously updated payment reference/metadata separately before transition RPC; concurrent duplicate requests could race across separate calls. | One service-role-only atomic RPC locks payment then attempt, validates ownership/correlation/expiry/amount/currency/transaction ID, writes payment/attempt/event atomically, handles duplicate and late notifications safely, and triggers outbox exactly once. |
| PAY-003 | P0 | Verify | Re-audit PayFast route after latest hardening commits. Implemented on working branch: constant-time signature comparison, bounded body, content-type/duplicate-key/parameter/length checks, UUID/transaction ID formats, status allowlist, ZAR, integer-cent comparison, 10s validation timeout, runtime/maxDuration and conservative IP handling. | Inspect current branch diff and verify trusted proxy/IP source, official IP range maintenance, callback URL allowlist, server validation, all failure modes and no partial state writes. Confirm against exact deployed candidate. |
| PAY-004 | P1 | Outstanding | Complete PayFast sandbox tests for signed custom attempt correlation and retry lifecycle. | Test checkout signature includes custom_str1 and PayFast returns it unchanged; success, cancellation, timeout, duplicate, out-of-order, stale/late, mismatched ID/amount/currency and concurrent ITN scenarios. |
| PAY-005 | P1 | In progress | Outbox integrity and reliability. Worker paid-status/ZAR guard implemented on working branch (commit `796c0dfd09c17baec6d8de46eeb92a1b6d5c2755`). | Verify current worker and live RPC parity; add bounded retry/max attempts, dead-letter/manual replay, alerting, lease/runtime alignment and idempotent notification delivery. |
| PAY-006 | P1 | Confirmed finding | Outbox schedule/retry mismatch. Worker backoff is 30 seconds to one hour, while recorded Vercel cron runs daily at 03:00; ITN also invokes worker synchronously. | Decide and test reliable frequent processing/queue trigger and recovery. Any Vercel schedule/config edit requires explicit approval. |
| PAY-007 | P1 | Verify | Audit every payment_events producer and participant-visible payload. Current ITN writes curated fields; transition RPC accepts arbitrary JSON payload; participants can SELECT event rows for their payments. | Strict allowlist and data minimisation for all producers; no raw ITN/signature/credentials/avoidable personal data; document event immutability and privileged correction path. |
| PAY-008 | P1 | Outstanding | Define refund, partial refund, dispute, chargeback, reversal and payout reconciliation operations. | State machine, accounting ledger/reconciliation, permissions, audit, customer/provider communication, support process and South African legal/accounting approval. |
| PAY-009 | P1 | Verify | Confirm PayFast merchant model, settlement and split payout capability. | Written merchant/product confirmation; otherwise documented manual settlement ledger and reconciliation. Do not promise automated split settlement. |
| PAY-010 | P1 | Outstanding | Independent accountant review of commission, VAT/tax, settlement, invoices, refunds/chargebacks and records. | Written review and required operational/reporting changes closed. |

## D. Application security and identity

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| SEC-001 | P0 | In progress | Complete route/action/API authorization inventory. | Every route/action/RPC has authentication, role, ownership, validation, rate limit and negative-test evidence. Service-role calls occur only after server-side checks. |
| SEC-002 | P1 | Approved / not verified | Email verification, password/reset controls, breached-password checks, failed-login detection and progressive rate limits. | Verify Supabase Auth settings and test reset expiry/single use, generic responses, safe redirect allowlist, post-change notification and session invalidation. |
| SEC-003 | P1 | Approved / not verified | Session lifecycle and revocation. Admin/provider session view/revoke/logout-everywhere; secure customer logout/expiry. | Verify refresh/session policies, cookie security, revocation tests and admin/provider device management. |
| SEC-004 | P0 | Approved / not verified | Strict customer/provider/admin role separation and RLS/server authorization. | Cross-role direct API regression suite, privilege escalation tests, role-change audit and admin protection. |
| SEC-005 | P1 | Approved / not verified | Sensitive document and financial data protection. | Classification, encryption at rest/in transit, private buckets, key separation/rotation/recovery, least-privilege retrieval and access audit. |
| SEC-006 | P1 | Approved / not verified | API input validation, rate limiting and abuse protection. | Endpoint inventory, schema validation, body-size limits, throttling, abuse tests and safe error responses. |
| SEC-007 | P1 | Approved / not verified | Upload validation and malware scanning. | Allowlisted MIME and magic bytes, size limits, quarantine, scanning, private storage and signed retrieval tests. |
| SEC-008 | P1 | Approved / not verified | Secrets and environment separation. | Service-role/PayFast/encryption keys server-only; Vercel preview/staging/production scopes verified; rotation procedure and secret scanning clean. |
| SEC-009 | P1 | Approved / not verified | Security headers, CSP/HSTS/frame restrictions, CSRF/origin/CORS and secure cookies. | Automated header checks and negative cross-origin/CSRF tests on preview and production configuration. |
| SEC-010 | P1 | Approved / not verified | WAF/DDoS and network/database restrictions. | Confirm provider configuration, rate controls, exposed ports, database access restrictions and alerting. |
| SEC-011 | P1 | Approved / not verified | Dependency, source, secret and CI security checks. | Dependabot/SCA, CodeQL or equivalent, secret scanning and CI gates; critical/high findings block release under approved policy. |
| SEC-012 | P1 | Approved / not verified | Admin audit and unusual-access detection. | Log actor, action, target, time, reason and sensitive read/download; alerts for anomalous access; protect logs from tampering. |
| SEC-013 | P1 | In progress | Independent penetration test and supplier assessments. Owner previously reported both underway. | Obtain reports, scope, findings/severity, remediation evidence and retest of critical/high findings. Assess PayFast, Supabase, Vercel, email and storage processors. |
| SEC-014 | P2 | Outstanding | Incident response and responsible disclosure. | Approved runbook, security contact, escalation, evidence preservation, POPIA breach assessment/notification process and tabletop exercise. |

## E. Testing, quality, performance and accessibility

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| QA-001 | P0 | Outstanding | Reproducible CI validation on exact release candidate. | `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` and test suites pass on same commit; attach logs/artifacts. |
| QA-002 | P0 | Outstanding | Unit/integration tests for database and business rules. | State machine, money/commission, ownership, idempotency, concurrency, RLS, RPC and outbox tests pass against disposable/staging environment. |
| QA-003 | P0 | Outstanding | Playwright end-to-end critical journeys. | Customer registration → booking → provider response → quote → approval → PayFast → job → completion → review; plus failure, cancellation, dispute and retry journeys. |
| QA-004 | P1 | Outstanding | Security regression and abuse testing. | Direct PostgREST, IDOR, privilege escalation, CSRF, XSS, injection, rate limit, upload and session tests pass. |
| QA-005 | P1 | Outstanding | Mobile/responsive verification. | Test widths 320, 375, 390, 768, 1024 and 1440 px across public/customer/provider/admin key journeys; no overflow; touch targets and forms usable. |
| QA-006 | P1 | Outstanding | Accessibility review. | Keyboard-only navigation, visible focus, semantic headings/landmarks, labels/errors, screen reader checks, contrast and WCAG 2.2 AA review; record exceptions. |
| QA-007 | P1 | Outstanding | Lighthouse and Core Web Vitals. | Measure public, customer, provider and admin routes on representative devices/network; agree and meet launch budgets. |
| QA-008 | P1 | Outstanding | Performance/database review. | Bundle analysis, image optimisation, lazy loading, pagination, query plans, indexes and network/API call review; no material regressions. |
| QA-009 | P1 | Outstanding | Browser/device compatibility. | Test current supported desktop/mobile browsers and low/mid-range Android devices relevant to Gauteng launch. |

## F. Vercel, operations, observability and recovery

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| OPS-001 | P0 | Verify | Confirm production deployment commit, domains, build settings and environment-variable scopes. | Record exact deployed SHA; confirm preview/staging/production isolation; no secrets in client bundles or logs. |
| OPS-002 | P1 | Outstanding | Structured logging, error monitoring and correlation IDs. | Monitor app/API, Supabase, PayFast, storage, payment/outbox, booking failures and security; redact PII/secrets; test alert delivery. |
| OPS-003 | P1 | Outstanding | Backup and restore verification. | Independent off-site database/file backup, encryption/access controls, documented RPO/RTO and successful restore to non-production with evidence. |
| OPS-004 | P1 | Outstanding | Disaster recovery and business continuity. | Runbook covers owner absence, emergency admin access, provider/customer communications, PayFast/Supabase/Vercel outage, compromise and restoration; tabletop/restore exercise. |
| OPS-005 | P1 | Outstanding | Outbox and scheduled-job operations. | Reliable cadence, timeout/lease fit, retry exhaustion, dead-letter queue, alerting, manual replay and runbook tested. |
| OPS-006 | P1 | Verify | Storage lifecycle, archive and retrieval. | Validate private access, scanning, signed URLs, 90-day archive trigger, R2 processor/region/cost/cross-border implications, legal hold and restore. |
| OPS-007 | P2 | Outstanding | Cost and capacity monitoring. | Budgets/alerts for Vercel, Supabase, storage, email and PayFast; load test expected launch traffic and define scaling triggers. |
| OPS-008 | P1 | Outstanding | Production rollback and release process. | Protected main, integration QA, reviewed PR, deployment health checks, rollback/forward-fix runbook and post-deploy smoke tests. |

## G. South African legal, privacy and business readiness

Legal and accounting positions require qualified South African advice. This tracker records engineering and operational work, not legal conclusions.

| ID | Priority | Status | Work item and evidence | Closure criteria / dependencies |
|---|---|---|---|---|
| LEG-001 | P0 | Outstanding | Company formation, ownership and IP. Company registration is planned before commercial launch; AutoCare Connect (Pty) Ltd is the preferred name, not confirmed registered. | CIPC registration, ownership/director records, IP assignment/source-code/brand/domain ownership and third-party licence review. |
| LEG-002 | P0 | Outstanding | South African legal review of marketplace model and consumer obligations. | Written review covering POPIA, PAIA, CPA, ECTA, provider/customer contracts, warranty/workmanship, refunds, disputes, insurance and liability allocation. |
| LEG-003 | P1 | Outstanding | Privacy governance and Information Officer responsibilities. | Identify/register responsible Information Officer and deputy where applicable; lawful basis/purpose mapping, privacy notices, data-subject request process, operator agreements and cross-border assessment. |
| LEG-004 | P1 | Outstanding | Required policy/document suite. | Review and approve Privacy Policy, Terms and Conditions, Cookie Policy, Disclaimer, PAIA Manual, Security Policy, Data Retention Policy and Incident Response Procedure. |
| LEG-005 | P1 | Outstanding | Data retention, deletion, export and legal holds. | Category-specific retention schedule; tested identity verification, export, deletion/anonymisation, backup expiry and legal hold. No blanket seven-year retention for all personal data. |
| LEG-006 | P1 | Outstanding | Provider agreement, verification and insurance standards. | Professionally validated verification/workshop assessment, training and agreement acceptance; appropriate provider insurance evidence and renewal/suspension process. |
| LEG-007 | P1 | Outstanding | PayFast merchant and banking readiness. | Approved merchant account, business bank, settlement/reconciliation process and processor terms; sandbox does not satisfy this gate. |
| LEG-008 | P1 | Outstanding | Accountant review. | Written sign-off on commission, VAT/tax, invoicing, financial records, settlements, refunds and chargebacks. |
| LEG-009 | P1 | Outstanding | Customer support and incident operations. | Staffed support, escalation ownership, dispute handling, response targets, customer communications and incident exercises. |

## H. Release gates and go-live decision

A release is not ready because all code tasks are merged. All evidence must refer to the same release candidate commit and intended production configuration.

### Gate 1 — Architecture and database
- [ ] DB-001 clean baseline replay and staging parity proven.
- [ ] DB-002 through DB-009 resolved or formally risk-accepted.
- [ ] Booking state machine and write permissions verified.
- [ ] Payment attempts and atomic ITN flow verified in sandbox/staging.
- [ ] Outbox paid invariant, retry exhaustion, dead-letter and monitoring verified.

### Gate 2 — Security and quality
- [ ] SEC-001 through SEC-014 reviewed; critical/high findings closed and retested.
- [ ] QA-001 through QA-009 passed on exact candidate commit.
- [ ] No unresolved critical/high dependency or secret-scanning findings.
- [ ] Mobile, accessibility and performance evidence recorded.

### Gate 3 — Operations and recovery
- [ ] OPS-001 through OPS-008 evidenced.
- [ ] Backup restore and disaster recovery exercise passed.
- [ ] Logging, alerts, support and rollback tested.

### Gate 4 — Legal and commercial
- [ ] LEG-001 through LEG-009 evidenced and professionally reviewed where required.
- [ ] Merchant, banking, accountant, provider insurance and contractual arrangements ready.

### Gate 5 — Owner approval
- [ ] Technical, operational and legal/business gates passed.
- [ ] Residual risks documented with owner and mitigation.
- [ ] Owner explicitly approves controlled go-live.

**No-go conditions:** unresolved critical/high security findings; payment or booking integrity failures; unreconciled production database/migration baseline; unverified backup restoration; material POPIA/privacy gaps; no incident/support capability; or missing owner approval.

## Working sequence

1. Complete read-only repository and database evidence inventory; keep local and production evidence separate.
2. Resolve the database migration baseline and establish a safe disposable/staging environment.
3. Finish booking field ownership/state machine and database write-boundary design.
4. Finalise payment attempts and atomic ITN implementation after schema baseline is ready.
5. Close outbox retry/dead-letter/monitoring and scheduled execution.
6. Complete application security and the 25 approved controls.
7. Run CI, integration, E2E, security, mobile, accessibility and performance suites.
8. Complete backups/restore, monitoring, incident response and deployment controls.
9. Complete South African legal/accounting/company/merchant readiness.
10. Conduct final release review and obtain explicit owner go-live approval.

## Evidence log

Append dated entries here. Every closure entry must identify the evidence source, branch/commit or environment, test performed and result. If evidence is missing or only local, say so.

| Date | Item(s) | Evidence / result | Branch, commit or environment | Reviewer |
|---|---|---|---|---|
| 2026-12-02 | Initial consolidated tracker | Consolidated current governance records, owner-supplied live DB audit results, local Docker Supabase findings and working-branch source reviews. No production DB, Vercel configuration or deployment changes made. | `work/security-hardening`; documentation update only | Architecture review |


## I. Additional experience scope and execution schedule — 2026-12-13

The detailed approved planning backlog is maintained in [PROJECT_EXECUTION_PLAN.md](PROJECT_EXECUTION_PLAN.md). The feature inventory addendum is in [FEATURE_STATUS.md](FEATURE_STATUS.md). These documents describe approved/planned scope, not completed implementation.

### Customer live-job sentiment

| ID | Priority | Status | Work item and closure criteria |
|---|---|---|---|
| UX-019 | P1 | Approved for planning — not implemented/verified | During an In Progress booking, the customer may select Happy, Neutral or Sad and update the selection. Provider sees only the latest status for their own booking. Sad may offer an optional private support request; it must not automatically create a dispute, change booking/payment state or publicly affect provider ratings. |

Sentiment safeguards:
- Server-side checks enforce customer ownership and the In Progress state for writes; provider reads are limited to their own booking.
- Allowlist the three values; rate-limit updates and handle concurrent/stale writes safely.
- Keep data private to booking participants and authorised support staff; audit privileged access.
- Explain purpose and visibility, make participation optional, minimise stored history and define retention.
- No public profile/review display and no automated provider penalty.
- Include RLS/IDOR, concurrency, abuse, mobile and accessibility tests.

### Provider photo verification and portfolio

| ID | Priority | Status | Work item and closure criteria |
|---|---|---|---|
| UX-020 | P1 | Approved planning scope — implementation unverified | Provider submits six verification photos: three completed-work and three workshop/premises photos. Admin reviews with status and reason. Public portfolio publication is a separate explicit approval step. |

Identity/address/qualification documents remain private and separate from public portfolio media. Validate actual file signatures and dimensions, size limits, quarantine/scan, remove EXIF/GPS metadata, and obtain rights/consent for identifiable people, vehicles and third-party property. Keep moderation audit history and a removal/reporting route.

### Other planned customer/provider experience items

- UX-021 — public provider gallery and enhanced provider profile, approved images only.
- UX-022 — customer favourites/bookmarks with customer-scoped RLS and unique customer/provider pair.
- UX-023 — improve existing search/filtering with pagination; inspect and reuse current directory.
- UX-024 — responsive global footer with About, How it works, provider discovery/onboarding, Help/FAQs, Contact/Support and approved legal links.
- UX-025 — FAQ/automotive education centre with editorial review and publication controls.
- UX-026 — Support Centre with booking-linked tickets, evidence, assignment, history and escalation.
- UX-027 — preserve existing customer introduction page and provide persistent How it works access.

These are P1 planned items, not evidence of implementation. See the execution plan for phase assignments and acceptance criteria.

### Revised owner schedule

- Fixed start: **14 December 2026**.
- Owner commitment remains **3 hours/day, 7 days/week (21 hours/week)**.
- Revised delivery target: **4 April 2027**, representing 16 weeks / 336 planned hours.
- Contingency: **5–18 April 2027** (42 hours).
- The previous 14-week target is extended by two weeks to accommodate the additional UX scope and integration/testing. The start date and weekly commitment are unchanged.
- Sunday review updates actual hours, evidence, blockers and forecast. Security, payment, database, legal and recovery gates must not be compressed to preserve the target date.

No application code, SQL, production database, Vercel configuration or deployment was changed by this planning update. The new execution plan is documentation only; no build or test result is claimed.


## J. Provider privacy and Supabase runtime audit — 2026-12-28

This section records owner-supplied read-only production database outputs and SQL Editor role-simulation results from the provider privacy review. These results describe the inspected database at the time of review; they do not establish that the same schema/configuration is present in every branch, staging environment or deployed application release.

### J.1 Public directory view

Inspected object: `public.public_provider_directory`.

Observed definition:

```sql
SELECT
    user_id,
    business_name,
    services,
    location,
    bio,
    years_experience,
    mobile_service,
    updated_at
FROM provider_profiles
WHERE approval_status = 'approved'
  AND is_active = true;
```

Observed view options:
- `security_barrier=true`
- `security_invoker=false`

Observed owner and relation properties:
- Owner: `postgres`
- Owner role has `BYPASSRLS=true` (not superuser).
- View itself: RLS disabled (views do not enforce table RLS as ordinary tables do).
- Underlying `provider_profiles`: RLS enabled, FORCE RLS disabled.
- Because this is a non-invoker view owned by `postgres`, view access runs with owner privileges; underlying table RLS must not be treated as the effective protection boundary for queries through this view.
- The view's explicit projection and WHERE predicate were inspected. The projection excludes `contact_email`, `contact_phone`, `approval_status` and `is_active`; it includes `user_id`.

Observed view grants:
- `anon`: SELECT
- `authenticated`: SELECT
- `postgres` and `service_role`: broad table-level privileges

Observed underlying-table grants:
- `authenticated`: restricted column-level INSERT/UPDATE/SELECT grants. SELECT was present for `bio`, `business_name`, `created_at`, `location`, `mobile_service`, `services`, `updated_at`, `user_id`, `years_experience`.
- `authenticated`: no SELECT grant shown for `contact_email` or `contact_phone`; INSERT and UPDATE were granted for those two fields.
- `anon`: no table-level grant shown on `provider_profiles`.
- `postgres` and `service_role`: broad table-level privileges.

### J.2 Provider profile RLS policies

Observed policies on `provider_profiles`:
- `providers_insert_own`: authenticated INSERT; WITH CHECK `auth.uid() = user_id`.
- `providers_update_own`: authenticated UPDATE; USING and WITH CHECK `auth.uid() = user_id`.
- `providers_public_read_approved`: anon and authenticated SELECT; predicate is `approval_status = 'approved' OR auth.uid() = user_id OR is_admin()`.

Important distinction:
- The table policy's approved branch does not include `is_active=true`.
- The public directory view itself explicitly filters both approved and active.
- Since the view is currently `security_invoker=false` and owned by a BYPASSRLS role, its own explicit projection/filter are the effective restrictions for this public access path.
- Direct table access and other access paths must be assessed separately.

### J.3 Owner profile RPC

Inspected function: `public.get_my_provider_profile()`.

Observed definition/configuration:
- No arguments.
- Returns `SETOF provider_profiles`.
- Owner: `postgres`.
- `SECURITY DEFINER=true`.
- Volatility: STABLE.
- Function search path: `pg_catalog, public`.
- Query filters on `p.user_id = auth.uid()`.
- EXECUTE granted to `authenticated`, `service_role` and `postgres`; no `anon` EXECUTE grant was shown.
- Because the function is SECURITY DEFINER and owned by a BYPASSRLS role, the explicit `auth.uid()` ownership predicate is a critical authorization boundary. The function returns the full provider row, including private contact columns, to its permitted caller.

### J.4 Read-only runtime checks performed

The owner supplied two provider profile IDs and ran SQL Editor role simulations using `SET LOCAL ROLE authenticated` and request JWT claim settings.

Results:
- Simulated Provider A identity returned only the row matching Provider A's UUID.
- Simulated Provider B identity returned only the row matching Provider B's UUID.
- Simulated `anon` execution of `get_my_provider_profile()` failed with PostgreSQL SQLSTATE `42501` (permission denied for function), as expected.
- An `anon` role query against `public_provider_directory` succeeded and returned five rows, exposing the view's public projection but not contact email/phone.
- Aggregate of `provider_profiles` showed 5 `approved / active` rows and 1 `pending / active` row.
- Public directory count was 5, matching the approved/active count and excluding the pending row in the observed dataset.
- Query for `is_active=false OR is_active IS NULL` returned no rows. Therefore, the inactive filter is present in the view definition, but runtime behaviour against an inactive row was not tested because no such row exists.
- Three observed profiles had `mobile_service=NULL`; the semantic meaning/default for this nullable field remains to be defined.

Limitations:
- These were SQL Editor role/claim simulations, not end-to-end requests using real Supabase Auth JWTs.
- The two owner-profile tests demonstrated matching own-row results, but no deliberate cross-account negative test was performed.
- No real anonymous/customer/provider/admin API test suite was run.
- No application build, lint, TypeScript, Playwright, performance or accessibility test was run as part of this database review.

### J.5 Findings and remediation queue

| ID | Priority | Status | Finding / required action |
|---|---|---|---|
| PRIV-001 | P1 | Confirmed finding | Public directory is a `security_invoker=false` view owned by `postgres`, whose role has BYPASSRLS. Keep its explicit safe projection and approved/active predicate under review; design a safer invoker-security or narrowly privileged alternative. Do not change the view setting alone. |
| PRIV-002 | P1 | In progress | Evaluate `security_invoker=true` with least-privilege underlying column grants and RLS. A blind change would likely break anon access because anon currently has no underlying provider table SELECT grant. Design grants and policies together. |
| PRIV-003 | P1 | In progress | Align direct-table public SELECT policy with intended publication rules. Current policy permits any approved profile regardless of `is_active`; decide whether inactive profiles should be hidden through every direct access path, not only the public view. Preserve owner and admin access. |
| PRIV-004 | P1 | Verify | Test `get_my_provider_profile()` with real Supabase JWTs for two separate provider accounts, anonymous caller, missing/invalid identity and deliberate cross-account access attempts. Confirm no caller-controlled identity substitution. |
| PRIV-005 | P1 | Verify | Review whether public `user_id` is necessary. Remove or replace with a public identifier if application routing does not require the internal auth UUID. |
| PRIV-006 | P2 | Verify | Define `mobile_service` null semantics and choose a consistent default/validation rule without silently changing existing records. |
| PRIV-007 | P1 | Outstanding | Implement automated regression tests for anon directory access, approved/active filtering, private-column non-disclosure, provider self-access, cross-provider denial and admin access. Include an inactive test fixture in non-production. |

### J.6 Change and deployment record

- All database queries and tests recorded in this section were read-only or transaction-scoped role simulations ending in ROLLBACK.
- No production schema, grants, policies, functions, views or records were changed.
- No migration was created or applied.
- No application code, Vercel configuration or deployment was changed.
- This tracker update is documentation-only on `work/security-hardening`.
- No lint, TypeScript, build or application test result is claimed.
- Remediation must be designed and tested in a safe non-production environment before any production SQL change, with explicit owner approval.


## K. Provider privacy remediation design — 2026-12-28

Design only. This is a proposed target, not an applied migration or an owner-approved production change. It was prepared after inspecting the existing privacy migration, core-schema policy definitions and current application consumers on `work/security-hardening`.

### K.1 Design decision

Preferred target: retain the restricted public directory view but change it to invoker security so the actual caller's underlying table grants and RLS policies apply.

Target view options:
- `security_barrier=true`
- `security_invoker=true`

Keep the explicit public projection:
- `user_id` (temporarily retained because current provider profile routes, directory queries and booking creation use it as the provider key)
- `business_name`
- `services`
- `location`
- `bio`
- `years_experience`
- `mobile_service`
- `updated_at`

Keep the view predicate:
- `approval_status = 'approved'`
- `is_active = true`

Do not expose `contact_email`, `contact_phone`, `approved_at`, or other private/admin-only fields through the public view.

### K.2 Required grants and RLS alignment

An invoker-security view requires the caller to have the underlying privileges needed by the view query. The design therefore requires least-privilege SELECT grants on the underlying columns used by the projection and filter, including `approval_status` and `is_active`. These two fields are publication-control metadata, not contact details; because direct table access is then possible, the RLS policies must ensure callers only see rows they are allowed to see.

Proposed policy intent:
- `anon`: SELECT only rows where approval is approved AND `is_active=true`.
- `authenticated`: SELECT approved AND active public rows; own profile; admin-authorised rows; and the minimum provider metadata needed for a customer's own historical booking relationship.
- No SELECT grant for `anon` or `authenticated` on `contact_email` or `contact_phone`.
- Keep provider INSERT/UPDATE ownership checks and existing server-side approval guard. Do not broaden write permissions.
- Keep `service_role` access server-only; never expose its key to client code.

Historical booking compatibility:
- Current customer dashboard queries bookings and joins `provider_profiles(business_name, location)`.
- If the authenticated public policy is tightened to active-only without an exception, customers may lose provider display metadata for a provider later deactivated after a booking.
- Preferred policy design includes a narrowly scoped authenticated SELECT exception when `auth.uid()` is the customer on a booking for that provider. The core migration's booking SELECT policy already limits customers to their own bookings and providers to their own bookings; confirm the live booking policies and query plan before implementing the EXISTS predicate.
- This exception must reveal only the existing public metadata columns, never provider contact details.
- Do not add the booking exception until testing confirms no policy recursion and correct historical access.

### K.3 Application compatibility findings

Inspected current working-branch consumers:
- `app/customer/page.tsx` reads public directory fields and also joins provider `business_name` and `location` to the customer's own bookings.
- `app/providers/[providerId]/page.tsx` reads the directory by `user_id` and uses that value for reviews and booking flow.
- `app/providers/[providerId]/actions.ts` verifies booking eligibility by selecting `user_id` from the public directory.
- `app/provider/actions.ts` also verifies eligibility through the directory and uses trusted server-side access for provider contact email.
- `lib/types.ts` defines `PublicProviderProfileRecord.user_id` as the directory key.

Therefore `user_id` is retained for this remediation to avoid breaking route and booking references. A future separate opaque `public_provider_id` could reduce exposure of the auth UUID, but requires a planned schema, route, foreign-key and API migration; it is not part of this narrow fix.

### K.4 RPC hardening design

Keep the owner-only RPC with:
- no caller-supplied user ID;
- explicit `auth.uid()` ownership predicate;
- fixed search path;
- EXECUTE granted only to intended authenticated/trusted roles, never anon.

Recommended hardening: replace `RETURNS SETOF provider_profiles` with an explicit `RETURNS TABLE (...)` list of fields required by the provider's own profile screen, including contact fields only where required. This prevents future columns from being silently added to the RPC response. Confirm all RPC callers and generated TypeScript types before changing the return signature.

### K.5 Implementation sequence (non-production first)

1. Reconcile the target migration against the authoritative live schema and the full ordered migration chain (DB-001 remains a blocker).
2. Inspect current live `bookings` RLS policies, provider-profile column ACLs, role memberships, PUBLIC grants and default privileges. The supplied evidence does not yet establish all inherited/effective privileges.
3. Prepare one transactional migration with explicit preconditions and postconditions:
   - replace provider SELECT policies with role-specific publication/owner/admin rules and a tested historical-booking exception if required;
   - grant only the exact view projection/filter columns to anon/authenticated;
   - revoke PUBLIC/anon/authenticated SELECT on private contact columns and any broad table-level SELECT;
   - recreate/alter the view with both security options enabled and the same safe projection/filter;
   - preserve INSERT/UPDATE grants and approval guard;
   - harden the owner RPC to an explicit output shape after caller review.
4. Apply only to a disposable database reconstructed from the authoritative baseline or a dedicated staging project after its baseline is complete. Do not use the current production project for experiments.
5. Test with real Supabase Auth JWTs and direct PostgREST requests, not only SQL Editor role simulations.
6. Compare pre/post schema, grants, policies, view definition, RPC ACL and application behaviour. Run lint, TypeScript, build and Playwright on the exact candidate commit.
7. Obtain explicit owner approval before any production SQL/migration or deployment.

### K.6 Acceptance test matrix

| Actor / path | Expected result |
|---|---|
| Anonymous: public directory | Only approved + active public projection |
| Anonymous: direct provider table read | Only explicitly granted public columns and RLS-eligible rows |
| Anonymous: contact email/phone | Denied |
| Anonymous: owner RPC | EXECUTE denied |
| Authenticated customer: public directory | Approved + active public projection |
| Authenticated customer: own historical booking provider join | Public business name/location available for own booking, including after provider deactivation if policy exception is approved |
| Authenticated customer: unrelated inactive/unapproved provider | Denied |
| Provider: own profile RPC | Own explicit profile output only |
| Provider A: Provider B private profile | Denied |
| Provider: another provider's private contact fields | Denied |
| Admin: intended profile management | Works only through explicitly authorised admin path |
| Service role | Server-only; no browser exposure |

Additional tests:
- Test both `anon` and `authenticated` against direct PostgREST table endpoints and the view.
- Test pending, rejected, approved-active and approved-inactive fixtures in non-production.
- Verify no contact fields in API JSON, logs, errors, realtime payloads or generated client types.
- Verify provider directory query plan and indexes after the policy change.
- Test RLS policies for recursion and avoid unbounded correlated scans; inspect EXPLAIN in non-production.

### K.7 Rollback and operational safeguards

- Use a single reviewed migration with transactional DDL where supported.
- Capture pre-change view definition, grants, policies and function definition in the migration review record.
- Rollback restores the prior view options, policies and exact grants; it must not restore broader contact-field SELECT privileges or accidentally leave anon with base-table access.
- Verify customer booking history, provider search, provider profile pages and booking eligibility immediately after staging deployment.
- No production rollback script should be run without owner approval and a current backup/recovery plan.

### K.8 Current status

- Target architecture: proposed.
- Application dependency review: partially completed on `work/security-hardening`.
- Exact live booking-policy and effective-privilege reconciliation: outstanding.
- Migration SQL: not written/applied.
- Staging baseline: incomplete; cannot yet validate migration.
- Real JWT/PostgREST tests: outstanding.
- Production change: not authorised and not performed.


## L. Payment outbox production privilege audit — 2026-12-31

This section records owner-supplied read-only SQL Editor output for the live production object `public.payment_processing_outbox`. It records effective ACL evidence visible in the supplied table-level and column-level privilege queries; it is not a complete proof of all role-inherited access or payment-flow security.

### L.1 Table-level and column-level privileges

Observed table-level grants:
- `postgres`: DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE.
- `service_role`: DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE.
- No table-level grants were shown for `authenticated` or `anon`.

Observed column-level grants:
- `postgres` and `service_role`: INSERT, REFERENCES, SELECT and UPDATE on each listed column: `attempts`, `available_at`, `claim_token`, `created_at`, `event_type`, `id`, `last_error`, `locked_until`, `payment_id`, `processed_at` and `status`.
- No column-level grants were shown for `authenticated` or `anon`.

Assessment:
- The supplied table and column ACL outputs indicate that ordinary Supabase API roles `authenticated` and `anon` have no direct table/column privileges on this outbox.
- The broad operational privileges are limited in the supplied outputs to the database owner role `postgres` and the trusted `service_role`. The service-role key must remain server-only.
- This is a positive least-privilege finding for direct outbox access. It does not prove that every SECURITY DEFINER function, trigger, API route, cron endpoint or service-role caller is safe.
- RLS enabled/forced flags and any policies have not yet been confirmed from the pending relation/policy query. Given the supplied grants, direct API access is already denied to `anon` and `authenticated`; nevertheless, record RLS state to complete the audit and guard against future grant changes.
- Role membership, PUBLIC/default privileges and any other inherited privileges were not established by these two outputs.

### L.2 Outstanding verification

| ID | Priority | Status | Finding / required action |
|---|---|---|---|
| PAY-011 | P1 | Confirmed finding — positive ACL evidence | Production outbox table-level and column-level grants shown only for `postgres` and `service_role`; no `anon` or `authenticated` grants were shown. Preserve server-only access and recheck after future migrations. |
| PAY-012 | P1 | Verify | Confirm `relrowsecurity`, `relforcerowsecurity` and all policies for `payment_processing_outbox`; inspect role membership, PUBLIC/default privileges and effective access before closing DB-002. |
| PAY-013 | P0 | In progress | Complete application-level PayFast ITN and outbox worker audit, including cron authentication, trusted caller boundary, signature/amount/currency/reference validation, claim-token handling, retry exhaustion, idempotency, notification delivery and safe logging. |

### L.3 Change and deployment record

- Evidence supplied by owner came from read-only SQL queries; no production database changes were made.
- No migration, grant, policy, function, table or row was changed.
- This tracker entry is documentation-only on `work/security-hardening`.
- No lint, TypeScript, build, application test or end-to-end payment test result is claimed.
- The finding is not a closure of the payment security review. Continue with the pending RLS query and source-code review of the current PayFast notification route and outbox worker.
