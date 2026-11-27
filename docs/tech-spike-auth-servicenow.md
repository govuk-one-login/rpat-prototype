# Tech Spike: User Identity & ServiceNow Caller Field

## Problem

When users raise support requests via ServiceNow, the "Caller" field is empty. We need to populate it with the authenticated user's identity so tickets are linked to the right person.

## Solution

1. **Authenticate user once** in the prototype (fake login page)
2. **Store user identity** in session (email)
3. **Pass identity to ServiceNow** when user raises a request (populates Caller field)

---

## Implementation

### Part 1: Fake Auth for Prototype

Create a simple login that stores the user's email in session.

**New files:**
- `app/views/login.html` - Email input form
- `app/middleware/auth.js` - Check session, redirect if not logged in

**Changes to `app/routes.js`:**

```javascript
// Login page
router.get('/login', (req, res) => {
  if (req.session.data?.isAuthenticated) {
    return res.redirect('/services');
  }
  res.render('login.html');
});

router.post('/login', (req, res) => {
  const email = req.body.email;
  req.session.data = req.session.data || {};
  req.session.data.isAuthenticated = true;
  req.session.data.userEmail = email;
  res.redirect('/services');
});

// Auth middleware for protected routes
function requireAuth(req, res, next) {
  if (!req.session.data?.isAuthenticated) {
    return res.redirect('/login');
  }
  res.locals.userEmail = req.session.data.userEmail;
  next();
}
```

### Part 2: Pass Identity to ServiceNow

When linking to ServiceNow, include the user's email as a URL parameter to populate the Caller field.

The exact parameter depends on how ServiceNow is configured, but typically:

```
https://gds.service-now.com/sp?id=sc_cat_item&...&sysparm_caller={userEmail}
```

Or if ServiceNow uses a different mechanism (e.g., SSO), the user may already be identified and we just need to ensure they're logged in before redirecting.

**Question for ServiceNow team:** How should we pass the caller identity - URL param, or does SSO handle it?

---

## Effort Estimate

- Fake login page: ~1 hour
- Auth middleware: ~30 mins
- ServiceNow link with caller param: ~30 mins (once we know the param name)

**Total: ~2 hours**

---

## Notes

- Users can already see their existing requests in ServiceNow - no changes needed there
- No timeline pressure for real auth (Auth0/OIDC) - fake login is fine for prototype
- Production app uses OIDC with session storage; we can align later if needed
