// Mock support cases data
// Adapter interface for future ServiceNow integration

const cases = [
  {
    id: "CASE-1042",
    rpId: "apprenticeship-digital-cert",
    category: "Integration issue",
    subject: "Token validation failing in staging environment",
    description: "We're receiving invalid_token errors when attempting to validate ID tokens in our staging environment. The same configuration works in our dev environment. Started occurring after we rotated our JWKS keys yesterday.",
    status: "in-progress",
    createdAt: "2025-01-10T09:30:00Z",
    updatedAt: "2025-01-13T11:20:00Z",
    updates: [
      { date: "2025-01-13T11:20:00Z", text: "Identified potential key caching issue. Investigating further.", author: "Support" },
      { date: "2025-01-12T14:15:00Z", text: "Assigned to integration team for investigation.", author: "Support" },
      { date: "2025-01-10T09:30:00Z", text: "Case created.", author: "System" }
    ]
  },
  {
    id: "CASE-1038",
    rpId: "apprenticeship-digital-cert",
    category: "Configuration change",
    subject: "Add additional redirect URI for new subdomain",
    description: "We need to add https://new.apprenticeship-cert.education.gov.uk/callback as an additional redirect URI for our production client.",
    status: "resolved",
    createdAt: "2025-01-06T14:00:00Z",
    updatedAt: "2025-01-08T10:30:00Z",
    updates: [
      { date: "2025-01-08T10:30:00Z", text: "Redirect URI added to production configuration. Please verify and confirm.", author: "Support" },
      { date: "2025-01-07T09:00:00Z", text: "Change approved. Scheduling update.", author: "Support" },
      { date: "2025-01-06T14:00:00Z", text: "Case created.", author: "System" }
    ]
  },
  {
    id: "CASE-1035",
    rpId: "apprenticeship-digital-cert",
    category: "General enquiry",
    subject: "Question about identity verification levels",
    description: "We're planning to expand our service and need clarification on the difference between P1 and P2 identity verification levels, and what would be required to support both.",
    status: "closed",
    createdAt: "2025-01-02T11:15:00Z",
    updatedAt: "2025-01-04T16:45:00Z",
    updates: [
      { date: "2025-01-04T16:45:00Z", text: "Case closed.", author: "System" },
      { date: "2025-01-04T16:40:00Z", text: "Glad that helped. Closing this case. Please raise a new request if you need further assistance.", author: "Support" },
      { date: "2025-01-03T10:00:00Z", text: "P1 provides basic identity confidence suitable for low-risk services. P2 provides higher confidence through document and biometric verification. See documentation: https://docs.sign-in.service.gov.uk/identity-verification/. Let us know if you need further guidance.", author: "Support" },
      { date: "2025-01-02T11:15:00Z", text: "Case created.", author: "System" }
    ]
  },
  {
    id: "CASE-1029",
    rpId: "register-trainee-teachers",
    category: "Integration issue",
    subject: "Intermittent 503 errors during authentication",
    description: "Users are occasionally seeing 503 errors when redirected back from One Login. Happens roughly 1 in 20 attempts. No pattern identified yet.",
    status: "open",
    createdAt: "2025-01-14T08:45:00Z",
    updatedAt: "2025-01-14T08:45:00Z",
    updates: [
      { date: "2025-01-14T08:45:00Z", text: "Case created.", author: "System" }
    ]
  }
];

// Simple in-memory store for new cases (resets on server restart)
let nextCaseNumber = 1043;

// Store initial state for reset
const initialCases = JSON.parse(JSON.stringify(cases));
let initialNextCaseNumber = 1043;

function listCases(rpId, callerEmail) {
  return cases
    .filter(c => c.rpId === rpId && (!callerEmail || c.callerEmail === callerEmail))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

function getCase(rpId, caseId) {
  return cases.find(c => c.id === caseId && c.rpId === rpId) || null;
}

function getCaseById(caseId) {
  return cases.find(c => c.id === caseId) || null;
}

function createCase(rpId, input) {
  const now = new Date().toISOString();
  const newCase = {
    id: `CASE-${nextCaseNumber++}`,
    rpId,
    category: input.category,
    subject: input.subject,
    description: input.description,
    callerEmail: input.callerEmail || null,
    status: "open",
    createdAt: now,
    updatedAt: now,
    updates: [
      { date: now, text: "Case created." + (input.callerEmail ? ` Submitted by ${input.callerEmail}` : ''), author: "System" }
    ]
  };
  cases.unshift(newCase);
  return newCase;
}

function updateCaseStatus(caseId, newStatus, updateText) {
  const caseItem = cases.find(c => c.id === caseId);
  if (!caseItem) return null;
  
  const now = new Date().toISOString();
  caseItem.status = newStatus;
  caseItem.updatedAt = now;
  caseItem.updates.unshift({
    date: now,
    text: updateText,
    author: "Support"
  });
  return caseItem;
}

function resetCases() {
  cases.length = 0;
  initialCases.forEach(c => cases.push(JSON.parse(JSON.stringify(c))));
  nextCaseNumber = initialNextCaseNumber;
}

function getAllCases() {
  return cases;
}

module.exports = {
  listCases,
  getCase,
  getCaseById,
  createCase,
  updateCaseStatus,
  resetCases,
  getAllCases,
  cases
};
