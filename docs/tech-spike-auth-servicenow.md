# Tech Spike: User Identity & ServiceNow Caller Field

## Problem

When users raise support requests via ServiceNow, the "Caller" field is empty. We need to populate it with the authenticated user's identity so tickets are linked to the right person.

## Solution

1. **Authenticate user once** in the prototype (fake login page)
2. **Store user email** in session
3. **Pass email to ServiceNow** when creating incidents (looks up user, sets `caller_id`)

---

## Implementation (Completed)

### Part 1: Fake Auth

**Files created:**
- `app/views/login.html` - Simple email input form
- `app/views/auth/setup-routes.js` - Login/logout routes and auth middleware

**How it works:**
1. User visits any protected route → redirected to `/login`
2. User enters email → stored in `req.session.data.userEmail`
3. User info available in all templates via `res.locals.user`
4. Header shows email and working "Sign out" link

**Routes protected:**
- `/services/*` - All service management
- `/support/*` - All support pages

### Part 2: ServiceNow Caller Integration

**Files modified:**
- `app/views/support/setup-routes.js` - Passes `callerEmail` when creating cases
- `app/data/support-cases-servicenow.js` - Looks up user by email, sets `caller_id`
- `app/data/support-cases.js` - Mock adapter also stores caller email

**How it works:**
1. User submits support request
2. Route handler gets `userEmail` from session
3. ServiceNow adapter:
   - Queries `/api/now/table/sys_user?email={email}` to find user's `sys_id`
   - If found, sets `caller_id` on the incident
   - Also appends email to description as fallback
4. Incident created with Caller field populated

### ServiceNow User Lookup

```javascript
// Lookup caller by email
const userQuery = `sysparm_query=email=${encodeURIComponent(callerEmail)}&sysparm_limit=1`;
const userData = await servicenowRequest(`/sys_user?${userQuery}`);
if (userData.result && userData.result.length > 0) {
  incident.caller_id = userData.result[0].sys_id;
}
```

**Note:** The user must exist in ServiceNow's `sys_user` table for the Caller field to be populated. If not found, the email is still included in the description.

---

## Testing

1. Start prototype: `npm start`
2. Go to `http://localhost:3000` → redirected to `/login`
3. Enter an email (use one that exists in your ServiceNow dev instance)
4. Go to Support → Raise a support request
5. Submit → Check ServiceNow incident has Caller field populated

---

## Files Changed

| File | Change |
|------|--------|
| `app/views/login.html` | New - login page |
| `app/views/auth/setup-routes.js` | New - auth routes/middleware |
| `app/routes.js` | Added auth setup, protected routes |
| `app/views/layouts/main.html` | Shows user email, working sign out |
| `app/views/support/setup-routes.js` | Passes callerEmail to createCase |
| `app/data/support-cases-servicenow.js` | Looks up user, sets caller_id |
| `app/data/support-cases.js` | Mock adapter stores callerEmail |

---

## Future Considerations

- **Real auth (Auth0/OIDC):** Replace fake login with real OIDC flow when needed
- **User provisioning:** May need to auto-create ServiceNow users if they don't exist
- **SSO:** If SSO is implemented between admin tool and ServiceNow, caller would be automatic
