//
// For guidance on how to create routes see:
// https://prototype-kit.service.gov.uk/docs/create-routes
//

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter();

const { setupAuthRoutes, requireAuth, loadUser } = require("./views/auth/setup-routes");
const { setupServiceRoutes } = require("./views/services/setup-routes");
const { setupNewUserServiceRoutes } = require("./views/new-user/setup-routes");
const { setupMigrateRoutes } = require("./views/migrate/setup-routes");
const { setupSupportRoutes } = require("./views/support/setup-routes");

// Auth routes (login/logout) - no auth required
setupAuthRoutes(router);

// Load user info for all routes (makes res.locals.user available)
router.use(loadUser);

// Protected routes - require authentication
router.use('/services', requireAuth);
router.use('/support', requireAuth);

// Setup all route handlers
setupServiceRoutes(router);
setupNewUserServiceRoutes(router);
setupMigrateRoutes(router);
setupSupportRoutes(router);

// Redirect root to services (will redirect to login if not authenticated)
router.get('/', (req, res) => {
  res.redirect('/services');
});
