// Factory to select support cases adapter based on configuration
// Uses mock adapter by default, ServiceNow when SERVICENOW_ENABLED=true

const path = require('path');
const fs = require('fs');

// Load .env file manually if it exists
const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      const value = valueParts.join('=').trim();
      if (!process.env[key.trim()]) {
        process.env[key.trim()] = value;
      }
    }
  });
}

const useMock = process.env.SERVICENOW_ENABLED !== 'true';

if (useMock) {
  console.log('[Support] Using mock adapter');
  module.exports = require('./support-cases');
} else {
  console.log('[Support] Using ServiceNow adapter');
  module.exports = require('./support-cases-servicenow');
}
