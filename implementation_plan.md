# RP Admin support experience: Firebreak implementation plan

## Repository and branch context
- Work inside the existing RP Admin tool prototype repository, on the user-created `FIRE-8` branch.
- Inspect the existing framework, routes, navigation, components, styling, tests and conventions before changing code.
- Reuse existing RP Admin shell, authentication simulation, layout and GOV.UK patterns wherever possible.
- Add the support journey as an isolated feature within the existing prototype; do not scaffold a separate application.
- Do not change unrelated functionality, switch branches, merge, push or deploy without instruction.
- If not on `FIRE-8`, stop and tell the user rather than changing branches automatically.

## Goal
Demonstrate a relying party (RP) creating, viewing and tracking a support case through a prototype One Login Admin (RPAT) interface. Explore, but do not depend on, integration with ServiceNow.

## Principles
- Build the RP-facing journey first, using fictional data.
- Keep case management in ServiceNow; do not build a replacement.
- Use GOV.UK Design System patterns and accessible, plain-English content.
- Keep a replaceable data adapter so mock data can later be swapped for an approved ServiceNow test integration.
- Never use production credentials, real RP data or live ServiceNow records.
- Treat this as a disposable proof of concept, not production-ready RPAT code.

## MVP scope
1. Support overview: list cases, status, last updated and a clear 'Raise a support request' action.
2. Create case: category, subject, description, validation and submit.
3. Confirmation: reference number and next-step explanation.
4. Case details: reference, category, description, status and dated updates.
5. Mock persistence and seeded fictional cases for repeatable demos.

### Out of scope
Attachments, notifications, internal assignment workflows, full authentication, production integration, complex categorisation, SLAs and production deployment.

## Proposed implementation
- Extend the existing RP Admin prototype on `FIRE-8`; use its existing framework and GOV.UK components rather than introducing a new stack.
- Define a small case-service interface: `listCases(rpId)`, `createCase(rpId, input)`, `getCase(rpId, caseId)`.
- Use a mock adapter with local persistence and fictional RP identity.
- Separate pages/components, case data and adapter logic.
- Design the adapter boundary to support future ServiceNow API mapping without assuming endpoint names or authentication methods.
- Enforce mock RP scoping in list and detail retrieval to demonstrate the intended access rule; explicitly note this is not a security control.

## Delivery tasks

### Phase 1: Scaffold and design
- [x] Inspect the existing RP Admin prototype, confirm branch `FIRE-8`, and identify reusable routes, shell and components.
- [x] Use and document the existing local run commands.
- [x] Add support navigation within the existing RP Admin shell.
- [x] Apply GOV.UK patterns, responsive layout and accessible form controls.

**Done when:** the support overview is navigable locally. ✅ Complete

### Phase 2: End-to-end mocked journey
- [x] Define types/schema for RP, case, case status and case updates.
- [x] Seed 3-5 fictional cases with different statuses.
- [x] Implement overview and case-detail views.
- [x] Implement case creation with required-field validation.
- [x] Implement confirmation with generated case reference.
- [x] Persist created cases across page refreshes for demos.
- [x] Add a controlled demo mechanism to progress a fictional case status.

**Done when:** an RP can create, find and inspect a case, then see an updated status. ✅ Complete

### Phase 3: ServiceNow technical spike
- [x] Request existing ServiceNow designs and API documentation.
- [x] Establish whether an approved sandbox/personal developer instance can be used.
- [ ] Identify available create/list/detail operations and case fields.
- [ ] Determine integration authentication, authorisation and RP-to-case mapping requirements.
- [x] Record unknowns and constraints in `technical_findings.md`.
- [ ] Only if authorised test access exists, implement a separate sandbox adapter and demonstrate a test case round trip.

**Done when:** feasibility and gaps are documented, whether or not live sandbox access is obtained. ⏳ PDI provisioned; ready for API exploration

### Phase 4: Test and refine
- [ ] Run 3-5 lightweight task-based walkthroughs with RPs or RP-facing colleagues if available.
- [ ] Test: find support, raise a request, locate and understand an existing case.
- [ ] Capture completion, hesitation, unclear language and missing information.
- [ ] Fix the most important usability issues.
- [ ] Record feedback in `research_findings.md` without personal data.

**Done when:** initial directional evidence is recorded.

### Phase 5: Demo and recommendation
- [ ] Prepare a reliable demo with seeded data and reset instructions.
- [ ] Demonstrate create, view and track.
- [ ] Clearly label mocked functionality versus verified ServiceNow functionality.
- [ ] Summarise user feedback, integration dependencies, security/ownership questions and next steps.
- [ ] Recommend proceed, investigate further or stop.

**Done when:** a repeatable demo and concise recommendation exist.

## Suggested five-day sequence
| Day | Priority | Exit criterion |
| --- | --- | --- |
| Monday | Scope, shell and journeys | Agreed MVP and navigable shell |
| Tuesday | Mocked case flows | Create/view/track works locally |
| Wednesday | ServiceNow spike | Integration decision and documented gaps |
| Thursday | Walkthroughs and refinements | Feedback captured, key fixes made |
| Friday | Demo and recommendation | Demo plus evidence-led next-step decision |

## Key decisions and risks
- **ServiceNow access delayed:** continue with mock adapter; never block the demo.
- **Existing prototype limitations:** use its existing patterns and document any gaps; do not build a parallel shell.
- **Authorisation:** real solution must enforce organisation/case access server-side, not trust a browser-provided RP ID.
- **Ownership:** prototype capability does not establish long-term ownership by Orchestration.
- **ServiceNow capabilities:** verify against actual implementation and approved documentation; do not invent APIs or status semantics.

## Acceptance criteria
- [ ] Prototype runs locally using documented commands.
- [ ] All four MVP states/screens are navigable and usable by keyboard.
- [ ] Required fields validate with understandable errors.
- [ ] New fictional cases persist and appear in the correct RP's list.
- [ ] Case detail displays status and update history.
- [ ] No real credentials, sensitive data or production changes are used.
- [ ] Technical unknowns and mock-vs-real boundaries are explicit.
- [ ] A concise Friday recommendation is available.

## First Kiro instruction
Read this file first. Confirm the working branch is `FIRE-8`, inspect the existing RP Admin prototype and reuse its architecture. Implement Phase 1, then Phase 2 incrementally. Before adding dependencies, explain why existing dependencies are insufficient. Keep changes local, runnable and testable. Do not attempt ServiceNow connectivity without explicit sandbox details and authorisation. Update checkboxes as work is completed and note any decisions or blockers.
