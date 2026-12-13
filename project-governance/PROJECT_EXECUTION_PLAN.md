# AutoCare Connect — Project Execution Plan

Last updated: 2026-12-13  
Repository: `Jebhlado/auto-service-mvp`  
Planning branch: `work/security-hardening`

## 1. Commitment and dates

- **Start date: Monday, 14 December 2026. This date is fixed.**
- Owner commitment: **3 hours per day, 7 days per week = 21 hours per week.**
- Revised planned delivery window: **16 weeks / 336 planned hours**, ending Sunday, 4 April 2027.
- Contingency: **Monday, 5 April to Sunday, 18 April 2027 (42 hours)**.
- Weekly review: every Sunday.
- Time zone: Africa/Johannesburg.

The previous 14-week plan is extended by two weeks to accommodate the approved customer experience features, provider media workflows, and the integration/testing they require. This is a planning target, not a production-readiness guarantee. Critical security, payment, database, legal or recovery findings may move the release date; they must not be waived to preserve the date.

## 2. Daily working rhythm

- 30 minutes: review the current task, dependencies and evidence.
- 2 hours: focused implementation, investigation or testing.
- 30 minutes: validation, notes and tracker update.

Every task must finish with evidence: code review, SQL inspection, test output, decision record or documented blocker. Do not mark a feature complete because a screen exists.

## 3. Sixteen-week delivery sequence

| Phase | Dates | Hours | Main outcomes |
|---|---|---:|---|
| 1. Database baseline and migration reconciliation | 14 Dec 2026 – 3 Jan 2027 | 63 | Reconcile schema, enums, constraints, indexes, RLS, policies, grants, triggers and RPCs. Establish safe disposable/staging replay. Design provider media and sentiment data boundaries before schema is frozen. |
| 2. Security and workflow remediation | 4 Jan – 24 Jan 2027 | 63 | Close booking write-boundary and role/RLS risks; harden PayFast and payment attempts; complete outbox paid-state, retry/dead-letter and idempotency controls; address upload and API security findings. |
| 3. Core application and customer/provider experience | 25 Jan – 21 Feb 2027 | 84 | Implement or verify booking lifecycle, provider verification/media approval, customer sentiment, provider portfolio, favourites, provider discovery improvements, responsive footer, FAQ/support entry points and approved customer journey gaps. Reuse existing components and workflows wherever safe. |
| 4. QA, security regression and user acceptance | 22 Feb – 14 Mar 2027 | 63 | Unit/integration/Playwright tests; payment and booking concurrency; RLS/IDOR and upload abuse tests; mobile widths; accessibility; performance and Lighthouse review; fix regressions. |
| 5. Compliance and production operations | 15 Mar – 28 Mar 2027 | 42 | POPIA/PAIA and policy review; retention/export/deletion; monitoring/logging; backup restore and disaster recovery; support and incident runbooks; supplier, merchant and accountant/legal evidence. |
| 6. Release preparation and owner decision | 29 Mar – 4 Apr 2027 | 21 | Final candidate validation, release checklist, production configuration review, smoke-test and rollback plan. Go-live only after all gates and explicit owner approval. |
| Contingency | 5 Apr – 18 Apr 2027 | 42 | Reserved for evidence gaps, defects, external dependencies and retesting. Not pre-allocated feature scope. |

## 4. Feature delivery backlog

Priority definitions: P0 = release blocker; P1 = launch scope; P2 = useful follow-on; P3 = explicitly deferred/future. Existing means implementation must be inspected and tested before rebuilding.

### Provider onboarding, verification and public profile

| ID | Priority | Feature / acceptance outcome | Planned phase |
|---|---|---|---|
| FEAT-001 | P1 | Provider verification workflow: SA ID, proof of address and applicable business/qualification documents; private access and manual admin approval. | 1–3 |
| FEAT-002 | P1 | Six provider verification photos: three examples of completed work and three workshop/repair-premises photos. Admin review with pending/approved/rejected status and reason. | 1–3 |
| FEAT-003 | P1 | Separate private verification evidence from customer-facing portfolio media. Only approved, intentionally published portfolio images may be shown publicly. | 1–3 |
| FEAT-004 | P1 | Public provider portfolio/gallery for approved completed-work and workshop photos; responsive thumbnails and full-size authorised viewing. | 3 |
| FEAT-005 | P1 | Enhanced provider public profile with services, service area, experience, mobile-service capability, approved images, rating/review summary and clear booking action. | 3 |
| FEAT-006 | P1 | Provider Agreement, mandatory training and activation gate; retain version, acceptance/completion evidence. | 1–3 |
| FEAT-007 | P1 | Provider schedules, capacity and no-double-booking enforcement; Africa/Johannesburg handling and 24-hour response/auto-expiry rules. | 1–3 |

### Customer booking and live job experience

| ID | Priority | Feature / acceptance outcome | Planned phase |
|---|---|---|---|
| FEAT-008 | P1 | Customer live job sentiment: Happy, Neutral or Sad during In Progress. Customer can update it; provider sees latest booking-scoped status; optional help request/escalation for Sad. No public display or automatic provider penalty. | 1–4 |
| FEAT-009 | P1 | Vehicle pre-work inspection evidence, distinct from initial booking photos; provider records condition and customer acknowledges or disputes before repair. | 3–4 |
| FEAT-010 | P1 | Booking chat and PDF attachments, retained according to approved retention rules and visible only to booking participants/authorised support. | 3–4 |
| FEAT-011 | P1 | Rescheduling and cancellation history, mutual reschedule acceptance, reason capture and safe payment/refund handling. | 2–4 |
| FEAT-012 | P1 | 24-hour and 2-hour email/in-app reminders; idempotent delivery and cancellation/reschedule invalidation. | 2–4 |
| FEAT-013 | P1 | Customer Protection and Workmanship Warranty acceptance: explicit unticked checkbox, policy version, actor and timestamp; South African legal review. | 3–5 |
| FEAT-014 | P1 | Verified completed-booking reviews: 1–5 stars, written review, provider reply, customer reporting and reasoned moderation. | 3–4 |
| FEAT-015 | P1 | Customer dashboard: upcoming/past bookings, status, quotes, payment/receipt, reschedule/cancel, disputes, reviews, account deletion and export entry points. Audit existing dashboard first. | 3–4 |
| FEAT-016 | P1 | Customer favourites/bookmarked providers with unique customer/provider relationship, own-record access and remove action. | 3 |
| FEAT-017 | P1 | Improve existing provider search: category/service/location filters, useful sorting, pagination and genuine service-area coverage. Do not rebuild the existing directory without evidence. | 3–4 |

### Website, support and trust

| ID | Priority | Feature / acceptance outcome | Planned phase |
|---|---|---|---|
| FEAT-018 | P1 | Responsive global footer: About, How it works, Find a provider, Become a provider, Help/FAQs, Contact/Support, Privacy, Terms, Cookie Policy, Disclaimer and PAIA. Add social links only for verified official accounts. | 3–5 |
| FEAT-019 | P1 | Public FAQ/automotive education centre with editorial approval, author/review dates, correction process and SEO basics. | 3–5 |
| FEAT-020 | P1 | Support Centre: booking-linked tickets, categories, evidence, statuses, assignment, history, escalation and email notifications with role-restricted access. | 3–5 |
| FEAT-021 | P1 | Customer introduction page is retained; add persistent How it works access, contextual guidance and support links. | 3 |
| FEAT-022 | P1 | Maintenance mode that protects existing bookings and PayFast processing while preventing new booking activity as configured. | 2–5 |
| FEAT-023 | P1 | Provider shareable profile/marketing kit, including QR and WhatsApp/social sharing assets; measure use without exposing private customer data. | 3–5 |

### Reliability, compliance and commercial controls

| ID | Priority | Feature / acceptance outcome | Planned phase |
|---|---|---|---|
| FEAT-024 | P0 | Complete booking/payment state integrity, payment-attempt retry, atomic PayFast ITN and reliable outbox processing. | 1–4 |
| FEAT-025 | P0 | Role/ownership checks, least-privilege RLS/grants, private storage, upload signature validation/scanning, rate limiting and admin audit. | 1–4 |
| FEAT-026 | P1 | Account deletion and personal data export with identity checks, lawful retention, legal holds and audit trail. | 2–5 |
| FEAT-027 | P1 | Monitoring, structured logs, alerting, backups, restore drills and disaster recovery. | 2–5 |
| FEAT-028 | P1 | Required South African policy suite and privacy/retention processes; qualified legal/accounting review. | 5 |
| FEAT-029 | P1 | Merchant, settlement, commission, refunds, chargebacks, tax/accounting and provider insurance readiness. | 2–6 |

### Deferred or post-launch scope

| ID | Priority | Feature / decision |
|---|---|---|
| FEAT-030 | P3 | SMS notifications deferred. Launch channels are email and in-app. |
| FEAT-031 | P3 | Push notifications excluded from initial launch unless separately approved. |
| FEAT-032 | P3 | Cash payments deferred. PayFast is the initial payment gateway. |
| FEAT-033 | P3 | Additional payment gateways deferred until separately prioritised. |
| FEAT-034 | P2 | Promotions/referrals: no launch reward until funding, terms and fraud controls are defined. |
| FEAT-035 | P2 | Storage archive to private object storage/R2 after 90 days from booking completion/cancellation is an approved direction, not a deletion deadline; confirm cost, region, processor and POPIA implications. |
| FEAT-036 | P3 | AutoCare Compliance AI Agent: research, reminders and report preparation only; no autonomous filing, payment or binding legal decisions. |
| FEAT-037 | P3 | Video attachments deferred pending cost, privacy and usage research. |

## 5. Sentiment feature — design and safeguards

- The control is available only to the customer who owns the active booking and only while the job is In Progress.
- Values are a small fixed allowlist: `happy`, `neutral`, `sad`. No free-form public status.
- The customer may change their current selection. Store the latest value and timestamp; retain a minimal change history only if needed for support/audit and with a defined retention period.
- Provider access is limited to the latest sentiment for their own booking. Admin/support access is permission-controlled and audited.
- A Sad selection may offer an optional private “Request help” action. It must not silently open a dispute, assert provider fault or automatically change payment/booking status.
- No sentiment is shown on public provider profiles, reviews or marketing pages.
- Explain the purpose and visibility before collection. Participation is optional; assess lawful basis, transparency, minimisation and retention under POPIA.
- Add server-side ownership/state validation, rate limits, abuse controls and tests for stale/concurrent updates and cross-booking access.
- Mobile UI must use accessible labels in addition to emoji, keyboard support, visible focus and sufficient touch targets.

## 6. Provider photo and document safeguards

- Identity, address and qualification documents remain private and must never be stored in a public portfolio bucket.
- Verification photos are private until reviewed. Public portfolio publication is a separate, explicit approval/publishing action.
- Validate file size, actual file signature and image dimensions; quarantine and scan uploads; re-encode images and remove EXIF/GPS metadata before public delivery.
- Restrict upload and review operations by provider/admin role and record moderation actor, time and reason.
- Obtain appropriate rights/consent for images containing customers, vehicle registration plates, people or third-party property. Provide a removal/reporting route.
- Use optimised thumbnails, lazy loading and responsive image delivery.

## 7. Launch channels and product decisions to preserve

- Initial geography: Gauteng/Ekurhuleni; only genuine provider coverage is displayed.
- Initial service categories: General Mechanics, Auto Electricians and Panel Beaters.
- Payment launch: PayFast only. Cash and additional gateways are deferred.
- Notifications launch: email and in-app. SMS is deferred; push is excluded unless separately approved.
- Platform commission decision: 15% platform / 85% provider, subject to merchant settlement capability and accountant/legal confirmation. Do not promise automated split settlement until PayFast confirms the merchant arrangement.
- Video attachments are deferred. Booking chat text/images and PDF are in scope.
- Marketing execution follows application launch readiness; initial focus is Gauteng/Ekurhuleni.

## 8. Quality gates applied to every feature

- Architecture and database: clear ownership, state transitions, indexes and data lifecycle.
- Security: authentication, authorisation, RLS, input validation, rate limiting, private storage and audit.
- Build: run lint, TypeScript, build and relevant automated tests on the same candidate commit; record actual results.
- Performance: avoid unbounded queries, use pagination, optimise images, lazy-load galleries and monitor bundle/network/database cost.
- Mobile: test 320, 375, 390, 768, 1024 and 1440 px; no horizontal overflow; usable touch targets and forms.
- Accessibility: semantic controls, labels, keyboard support, focus states, contrast and screen-reader announcements.
- Supabase: verify RLS, grants, constraints, RPC permissions, indexes and migration replay.
- Vercel: verify environment separation, server-only secrets, runtime/cron limits, headers and deployment configuration.
- South African compliance: assess POPIA/PAIA and CPA implications; update privacy, terms, retention, incident and provider/customer policy documents as needed.
- Production readiness: monitoring, logs, backups/restore, deletion/export, MFA, support, incident response, disaster recovery and owner go-live approval.

## 9. Governance and change control

- Work only on the authorised `work/security-hardening` branch for approved documentation/remediation.
- Preserve `main` and `integration`; no branch creation, merge, deployment or production changes without explicit approval.
- Production Supabase remains read-only during baseline reconstruction. No migration is applied until the baseline is reconciled and the owner approves the specific operation.
- Preserve existing local untracked/modified files. Do not reset, clean, stash or discard them.
- Existing features must be audited before rebuilding. Status means evidence-based implementation, not design approval.
- Sunday review updates: completed hours, evidence, blockers, next week's 21-hour allocation, schedule forecast and risk register.
- If a P0/P1 dependency slips, reforecast the finish date; do not compress security, privacy or QA gates.

## 10. First work session — Monday, 14 December 2026

1. Confirm current branch and preserve the working tree exactly as found.
2. Continue read-only database baseline inspection and reconcile the remaining enum/index/trigger/RPC evidence.
3. Review the six-photo provider verification requirements and sentiment data boundary before finalising schema design.
4. Select one bounded task for the remaining time; do not apply SQL or alter production configuration.
5. Record evidence and the next day's task.

**Current status:** planning baseline only. This document does not claim that the listed features are implemented, that tests pass, or that the system is production-ready.
