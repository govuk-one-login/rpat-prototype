# Technical Findings: ServiceNow Integration for RP Support Experience

## Document purpose

This document captures technical findings from the FIRE-8 proof of concept, focusing on how the prototype support experience could integrate with ServiceNow. It does not assume ServiceNow capabilities that have not been verified.

---

## 1. Current architecture

### Mock case-management interface

The prototype uses a simple adapter pattern in `app/data/support-cases.js`:

```javascript
// Current interface
listCases(rpId)        // Returns cases filtered by RP organisation
getCase(rpId, caseId)  // Returns single case if RP matches
createCase(rpId, input) // Creates case with category, subject, description
```

### Case data model

```javascript
{
  id: "CASE-1042",              // Unique reference
  rpId: "apprenticeship-digital-cert",  // RP organisation identifier
  category: "Integration issue",
  subject: "Token validation failing",
  description: "Full description...",
  status: "open" | "in-progress" | "resolved" | "closed",
  createdAt: "2025-01-10T09:30:00Z",
  updatedAt: "2025-01-13T11:20:00Z",
  updates: [
    { date: "...", text: "Update message", author: "Support" }
  ]
}
```

### Separation of concerns

| Layer | Location | Responsibility |
|-------|----------|----------------|
| Routes | `app/views/support/setup-routes.js` | HTTP handling, validation, rendering |
| Data adapter | `app/data/support-cases.js` | Case CRUD operations |
| Views | `app/views/support/*.html` | Presentation |

The routes layer calls the data adapter without knowledge of whether data is mocked or from an external API. This separation enables swapping the mock adapter for a ServiceNow adapter.

---

## 2. Proposed integration approach

### Adapter replacement strategy

Create a new adapter module that implements the same interface:

```
app/data/
├── support-cases.js          # Current mock adapter
├── support-cases-servicenow.js  # Future ServiceNow adapter
└── support-cases-factory.js  # Selects adapter based on config
```

The factory would check environment configuration:

```javascript
// support-cases-factory.js
if (process.env.SERVICENOW_ENABLED === 'true') {
  module.exports = require('./support-cases-servicenow');
} else {
  module.exports = require('./support-cases');
}
```

### Required adapter methods for ServiceNow

| Method | ServiceNow operation needed |
|--------|----------------------------|
| `listCases(rpId)` | Query incidents/cases filtered by caller organisation |
| `getCase(rpId, caseId)` | Retrieve single incident with work notes/comments |
| `createCase(rpId, input)` | Create incident with caller, category, short description, description |

---

## 3. Required ServiceNow capabilities

### API operations (to be verified)

The integration would likely require:

| Operation | Purpose | Notes |
|-----------|---------|-------|
| Create incident | Submit new support request | Need to confirm table name and required fields |
| Query incidents | List cases for an organisation | Need filtering capability by caller/organisation |
| Get incident | Retrieve case details | Need to include work notes or comments |
| Get incident history | Show case updates | May be separate API or included in incident response |

### Unknown ServiceNow specifics

- **Table structure**: Is it `incident`, `case`, `sn_customerservice_case`, or custom?
- **Field names**: What are the actual field names for subject, description, status?
- **Status values**: What status values does the existing implementation use?
- **Work notes vs comments**: How are internal vs external updates distinguished?
- **Organisation field**: How are callers associated with RP organisations?
- **Category taxonomy**: What categories exist? Are they configurable?

---

## 4. Authentication and authorisation considerations

### Authentication options (to be verified)

| Method | Considerations |
|--------|----------------|
| Basic auth | Simple but credentials in environment; not recommended for production |
| OAuth 2.0 | Preferred; need to confirm ServiceNow instance supports it |
| API key | May be available; check ServiceNow configuration |
| Service account | Likely needed for server-to-server calls |

### Authorisation requirements

| Requirement | Implementation consideration |
|-------------|------------------------------|
| RP can only see own cases | Must be enforced server-side, not by filtering in browser |
| RP identity must be verified | Cannot trust client-provided RP ID |
| Service account permissions | Need read/write to relevant ServiceNow tables |

### Security questions

1. How does RPAT authenticate the RP user? (Existing auth mechanism)
2. How do we map authenticated RP user to ServiceNow caller/organisation?
3. Should RPAT use a single service account or per-RP credentials?
4. How do we prevent an RP from accessing another RP's cases?
5. What audit logging is required?

---

## 5. RP organisation association

### Current prototype approach

The prototype uses a hardcoded `CURRENT_RP_ID` that matches the service ID in `app/data/services.js`:

```javascript
const CURRENT_RP_ID = "apprenticeship-digital-cert";
```

Cases are filtered by this ID:

```javascript
function listCases(rpId) {
  return cases.filter(c => c.rpId === rpId);
}
```

### Production requirements

| Requirement | Approach |
|-------------|----------|
| RP identity from auth | Extract from session/token after RPAT authentication |
| Map to ServiceNow org | Need mapping table or consistent identifier |
| Enforce at API level | ServiceNow query must filter by organisation |

### Open questions

1. What identifier links an RPAT user to their organisation?
2. Does ServiceNow have a corresponding organisation/account record?
3. How are new RP organisations provisioned in ServiceNow?
4. Can one user belong to multiple RP organisations?

---

## 6. Case statuses and updates

### Current prototype statuses

```javascript
const statuses = [
  { value: "open", text: "Open" },
  { value: "in-progress", text: "In progress" },
  { value: "resolved", text: "Resolved" },
  { value: "closed", text: "Closed" }
];
```

### ServiceNow status mapping (to be verified)

ServiceNow typically uses numeric state values. A mapping would be needed:

```javascript
// Example - actual values TBD
const statusMap = {
  1: "open",        // New
  2: "in-progress", // In Progress
  3: "in-progress", // On Hold
  6: "resolved",    // Resolved
  7: "closed"       // Closed
};
```

### Case updates/history

The prototype shows a timeline of updates. ServiceNow options:

| ServiceNow feature | Visibility | Use case |
|-------------------|------------|----------|
| Work notes | Internal only | Not shown to RP |
| Additional comments | Customer visible | Show to RP |
| Activity stream | Configurable | May include both |
| Audit history | System changes | Status transitions |

**Question**: Which ServiceNow field(s) should populate the RP-visible update history?

---

## 7. Dependencies on existing ServiceNow implementation

### Questions for ServiceNow team

1. **Instance details**: Which ServiceNow instance would RPAT connect to?
2. **Existing integration**: Is there an existing API for RP support cases?
3. **Table/record structure**: What tables and fields are used for RP cases?
4. **Authentication setup**: What auth method is available/preferred?
5. **Test environment**: Is there a sandbox instance for development?
6. **Rate limits**: Are there API rate limits to consider?
7. **SLAs**: Are there existing SLA definitions that affect status display?

### Potential blockers

| Blocker | Impact | Mitigation |
|---------|--------|------------|
| No API access | Cannot integrate | Continue with mock; escalate |
| No test instance | Cannot develop safely | Request sandbox provisioning |
| No organisation mapping | Cannot filter cases | Define mapping strategy |
| Incompatible status model | UI mismatch | Agree mapping with support team |

---

## 8. Security considerations

### Data protection

- Case descriptions may contain sensitive information
- Must not expose one RP's cases to another
- Audit trail required for case access

### API security

- Credentials must not be committed to repository
- Use environment variables or secrets manager
- HTTPS required for all ServiceNow API calls

### Access control

- Server-side enforcement of RP-to-case association
- No client-side filtering as sole access control
- Consider IP allowlisting if ServiceNow supports it

---

## 9. Open questions summary

### Must answer before integration

1. Which ServiceNow instance and table structure?
2. What authentication method is available?
3. How are RP organisations represented in ServiceNow?
4. What API operations are available (create, read, list)?
5. Is there a test/sandbox environment?

### Should clarify for production

6. How are case categories defined and maintained?
7. What status values and transitions exist?
8. Which fields are visible to RPs vs internal?
9. Are there rate limits or quotas?
10. What audit/logging requirements exist?

### Design decisions needed

11. Should RPAT cache case data or always fetch live?
12. How should API errors be presented to RPs?
13. Should RPs be able to add comments to cases?
14. How should attachments be handled (out of MVP scope)?

---

## 10. Recommended next steps

### Completed

1. ~~Request ServiceNow documentation~~ — Using Personal Developer Instance
2. ~~Request sandbox access~~ — **PDI provisioned: https://dev467405.service-now.com**
3. ~~Configure environment~~ — `.env.example` created, adapter implemented
4. ~~Test the connection~~ — **Working**
5. ~~Implement adapter~~ — **Complete: list, get, create incidents working**

### Verified ServiceNow operations

| Operation | Endpoint | Status |
|-----------|----------|--------|
| List incidents | `GET /api/now/table/incident` | ✅ Working |
| Get incident | `GET /api/now/table/incident?number=X` | ✅ Working |
| Create incident | `POST /api/now/table/incident` | ✅ Working |

### Remaining for production readiness

6. **RP organisation mapping** — Link RPAT users to ServiceNow companies
7. **Work notes/comments** — Fetch update history for case detail view
8. **Error handling** — Graceful degradation if ServiceNow unavailable
9. **OAuth authentication** — Replace basic auth for production
10. **Rate limiting** — Handle API quotas

---

## Appendix: Mock adapter as reference implementation

The current mock adapter serves as a specification for the ServiceNow adapter:

```javascript
// Interface contract

/**
 * List cases for an RP organisation
 * @param {string} rpId - Organisation identifier
 * @returns {Array} Cases sorted by updatedAt descending
 */
function listCases(rpId) { }

/**
 * Get single case if it belongs to the RP
 * @param {string} rpId - Organisation identifier  
 * @param {string} caseId - Case reference
 * @returns {Object|null} Case or null if not found/not authorised
 */
function getCase(rpId, caseId) { }

/**
 * Create a new case
 * @param {string} rpId - Organisation identifier
 * @param {Object} input - { category, subject, description }
 * @returns {Object} Created case with generated ID
 */
function createCase(rpId, input) { }
```

The ServiceNow adapter must implement these methods, translating between the prototype's data model and ServiceNow's API.
