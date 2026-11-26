const { listCases, getCase, createCase, updateCaseStatus, resetCases, getAllCases } = require("../../data/support-cases-factory");
const { services } = require("../../data/services");

// Mock: current user's service (simulates RP context)
const CURRENT_RP_ID = "apprenticeship-digital-cert";

const categories = [
  { value: "integration-issue", text: "Integration issue" },
  { value: "configuration-change", text: "Configuration change" },
  { value: "production-request", text: "Production access request" },
  { value: "general-enquiry", text: "General enquiry" }
];

function getCategoryText(value) {
  const cat = categories.find(c => c.value === value);
  return cat ? cat.text : value;
}

function setupSupportRoutes(router) {

  // Support overview - list cases
  router.get("/support", async (req, res) => {
    const cases = await listCases(CURRENT_RP_ID);
    const service = services.find(s => s.id === CURRENT_RP_ID);
    res.render("support/index.html", { cases, service });
  });

  // Create case - form
  router.get("/support/new", (req, res) => {
    const service = services.find(s => s.id === CURRENT_RP_ID);
    res.render("support/new.html", { service, categories, errors: null, values: {} });
  });

  // Create case - submit
  router.post("/support/new", async (req, res) => {
    const service = services.find(s => s.id === CURRENT_RP_ID);
    const { category, subject, description } = req.body;
    const errors = [];

    if (!category) {
      errors.push({ field: "category", message: "Select a category" });
    }
    if (!subject || subject.trim() === "") {
      errors.push({ field: "subject", message: "Enter a subject" });
    }
    if (!description || description.trim() === "") {
      errors.push({ field: "description", message: "Enter details about your request" });
    }

    if (errors.length > 0) {
      return res.render("support/new.html", {
        service,
        categories,
        errors,
        values: { category, subject, description }
      });
    }

    const newCase = await createCase(CURRENT_RP_ID, {
      category: getCategoryText(category),
      subject: subject.trim(),
      description: description.trim()
    });

    req.session.data = req.session.data || {};
    req.session.data["new-case-id"] = newCase.id;
    res.redirect("/support/confirmation");
  });

  // Confirmation
  router.get("/support/confirmation", async (req, res) => {
    const caseId = req.session.data && req.session.data["new-case-id"];
    const supportCase = caseId ? await getCase(CURRENT_RP_ID, caseId) : null;
    res.render("support/confirmation.html", { supportCase });
  });

  // Case detail
  router.get("/support/cases/:caseId", async (req, res) => {
    const supportCase = await getCase(CURRENT_RP_ID, req.params.caseId);
    if (!supportCase) {
      return res.redirect("/support");
    }
    const service = services.find(s => s.id === CURRENT_RP_ID);
    res.render("support/case-detail.html", { supportCase, service });
  });

  // === Demo controls (not part of RP-facing interface) ===
  
  const statuses = [
    { value: "open", text: "Open" },
    { value: "in-progress", text: "In progress" },
    { value: "resolved", text: "Resolved" },
    { value: "closed", text: "Closed" }
  ];

  // Demo control panel
  router.get("/support/demo", (req, res) => {
    const allCases = getAllCases();
    res.render("support/demo.html", { cases: allCases, statuses, success: req.query.success });
  });

  // Update case status
  router.post("/support/demo/update-status", (req, res) => {
    const { caseId, newStatus, updateText } = req.body;
    const text = updateText && updateText.trim() ? updateText.trim() : `Status changed to ${newStatus}.`;
    updateCaseStatus(caseId, newStatus, text);
    res.redirect("/support/demo?success=Case " + caseId + " updated");
  });

  // Reset all cases
  router.post("/support/demo/reset", (req, res) => {
    resetCases();
    res.redirect("/support/demo?success=Demo data reset");
  });

  // Test ServiceNow connection
  router.get("/support/demo/test-servicenow", async (req, res) => {
    try {
      const servicenowAdapter = require("../../data/support-cases-servicenow");
      const result = await servicenowAdapter.testConnection();
      res.json(result);
    } catch (error) {
      res.json({ success: false, message: error.message });
    }
  });
}

module.exports = { setupSupportRoutes };
