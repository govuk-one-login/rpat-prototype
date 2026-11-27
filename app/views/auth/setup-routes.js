// Authentication routes and middleware for prototype
// Simulates SSO by storing user email in session

function setupAuthRoutes(router) {

  // Login page
  router.get('/login', (req, res) => {
    if (req.session.data?.isAuthenticated) {
      return res.redirect('/services');
    }
    res.render('login.html');
  });

  // Login submit
  router.post('/login', (req, res) => {
    const email = req.body.email;
    
    if (!email || !email.includes('@')) {
      return res.render('login.html', { error: 'Enter a valid email address' });
    }

    req.session.data = req.session.data || {};
    req.session.data.isAuthenticated = true;
    req.session.data.userEmail = email;
    req.session.data.userName = email.split('@')[0].replace(/[._]/g, ' ');
    
    res.redirect('/services');
  });

  // Logout
  router.get('/logout', (req, res) => {
    if (req.session.data) {
      req.session.data.isAuthenticated = false;
      req.session.data.userEmail = null;
      req.session.data.userName = null;
    }
    res.redirect('/login');
  });
}

// Middleware to require authentication
function requireAuth(req, res, next) {
  if (!req.session.data?.isAuthenticated) {
    return res.redirect('/login');
  }
  // Make user info available to all templates
  res.locals.user = {
    email: req.session.data.userEmail,
    name: req.session.data.userName
  };
  next();
}

// Middleware to make user available (but not require auth)
function loadUser(req, res, next) {
  if (req.session.data?.isAuthenticated) {
    res.locals.user = {
      email: req.session.data.userEmail,
      name: req.session.data.userName
    };
  }
  next();
}

module.exports = { setupAuthRoutes, requireAuth, loadUser };
