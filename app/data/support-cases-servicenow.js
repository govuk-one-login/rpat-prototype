// ServiceNow adapter for support cases
// Implements same interface as support-cases.js (mock adapter)

const https = require('https');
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

const INSTANCE_URL = process.env.SERVICENOW_INSTANCE_URL || 'https://dev467405.service-now.com';
const USERNAME = process.env.SERVICENOW_USERNAME || 'admin';
const PASSWORD = process.env.SERVICENOW_PASSWORD || '';

// Basic auth header
function getAuthHeader() {
  const credentials = Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64');
  return `Basic ${credentials}`;
}

// Map ServiceNow incident state to our status
function mapStatus(state) {
  const stateMap = {
    1: 'open',        // New
    2: 'in-progress', // In Progress
    3: 'in-progress', // On Hold
    6: 'resolved',    // Resolved
    7: 'closed',      // Closed
    8: 'closed'       // Cancelled
  };
  return stateMap[state] || 'open';
}

// Transform ServiceNow incident to our case format
function transformIncident(incident) {
  return {
    id: incident.number,
    rpId: incident.company?.value || incident.caller_id?.value || 'unknown',
    category: incident.category || 'General enquiry',
    subject: incident.short_description || '',
    description: incident.description || '',
    status: mapStatus(parseInt(incident.state)),
    createdAt: incident.sys_created_on,
    updatedAt: incident.sys_updated_on,
    updates: []
  };
}

// HTTPS request helper
function servicenowRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(INSTANCE_URL);
    
    const options = {
      hostname: url.hostname,
      port: 443,
      path: `/api/now/table${path}`,
      method: method,
      rejectUnauthorized: false, // Allow self-signed certs for PDI
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error(`Invalid JSON response: ${data.substring(0, 100)}`));
          }
        } else {
          reject(new Error(`ServiceNow API error: ${res.statusCode} - ${data.substring(0, 200)}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`Request failed: ${error.message}`));
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    
    req.end();
  });
}

// List cases for a user (filtered by caller email)
async function listCases(rpId, callerEmail) {
  try {
    let query = 'sysparm_query=ORDERBYDESCsys_updated_on&sysparm_limit=50';
    
    // If we have a caller email, filter by it
    if (callerEmail) {
      // First lookup the user's sys_id
      try {
        const userQuery = `sysparm_query=email=${encodeURIComponent(callerEmail)}&sysparm_limit=1`;
        const userData = await servicenowRequest(`/sys_user?${userQuery}`);
        if (userData.result && userData.result.length > 0) {
          const callerId = userData.result[0].sys_id;
          query = `sysparm_query=caller_id=${callerId}^ORDERBYDESCsys_updated_on&sysparm_limit=50`;
          console.log(`[ServiceNow] Filtering incidents by caller_id: ${callerId}`);
        } else {
          console.log(`[ServiceNow] No user found for ${callerEmail}, showing no incidents`);
          return []; // No user = no incidents for them
        }
      } catch (e) {
        console.log(`[ServiceNow] Could not lookup caller for filtering: ${e.message}`);
        return [];
      }
    }
    
    const data = await servicenowRequest(`/incident?${query}`);
    
    console.log('[ServiceNow] listCases response:', JSON.stringify(data.result?.length || 0), 'incidents');
    
    const cases = (data.result || []).map(transformIncident);
    console.log('[ServiceNow] Transformed cases:', cases.length);
    return cases;
  } catch (error) {
    console.error('[ServiceNow] listCases error:', error.message);
    return [];
  }
}

// Get single case
async function getCase(rpId, caseId) {
  try {
    const query = `sysparm_query=number=${caseId}`;
    const data = await servicenowRequest(`/incident?${query}`);
    
    if (!data.result || data.result.length === 0) {
      return null;
    }

    const incident = transformIncident(data.result[0]);
    
    // Add basic update entry
    incident.updates = [{ date: incident.createdAt, text: 'Case created.', author: 'System' }];

    return incident;
  } catch (error) {
    console.error('ServiceNow getCase error:', error.message);
    return null;
  }
}

// Create new case
async function createCase(rpId, input) {
  try {
    // First, try to find the caller by email in ServiceNow
    let callerId = null;
    if (input.callerEmail) {
      try {
        const userQuery = `sysparm_query=email=${encodeURIComponent(input.callerEmail)}&sysparm_limit=1`;
        const userData = await servicenowRequest(`/sys_user?${userQuery}`);
        if (userData.result && userData.result.length > 0) {
          callerId = userData.result[0].sys_id;
          console.log(`[ServiceNow] Found caller sys_id for ${input.callerEmail}: ${callerId}`);
        } else {
          console.log(`[ServiceNow] No user found for email ${input.callerEmail}, caller will be empty`);
        }
      } catch (e) {
        console.log(`[ServiceNow] Could not lookup caller: ${e.message}`);
      }
    }

    const incident = {
      short_description: input.subject,
      description: input.description + (input.callerEmail ? `\n\nSubmitted by: ${input.callerEmail}` : ''),
      category: input.category,
      state: 1,
      impact: 3,
      urgency: 3
    };

    // Set caller_id if we found the user
    if (callerId) {
      incident.caller_id = callerId;
    }

    const data = await servicenowRequest('/incident', 'POST', incident);
    return transformIncident(data.result);
  } catch (error) {
    console.error('ServiceNow createCase error:', error.message);
    throw error;
  }
}

// Test connection to ServiceNow
async function testConnection() {
  try {
    // Debug: show what credentials are loaded (mask password)
    const debug = {
      instanceUrl: INSTANCE_URL,
      username: USERNAME,
      passwordSet: PASSWORD ? `yes (${PASSWORD.length} chars)` : 'no'
    };
    
    const data = await servicenowRequest('/incident?sysparm_limit=1');
    return { 
      success: true, 
      message: `Connected to ${INSTANCE_URL}`, 
      incidentCount: data.result?.length || 0,
      debug
    };
  } catch (error) {
    return { 
      success: false, 
      message: error.message,
      debug: {
        instanceUrl: INSTANCE_URL,
        username: USERNAME,
        passwordSet: PASSWORD ? `yes (${PASSWORD.length} chars)` : 'no'
      }
    };
  }
}

module.exports = {
  listCases,
  getCase,
  createCase,
  testConnection,
  getCaseById: () => null,
  updateCaseStatus: () => null,
  resetCases: () => {},
  getAllCases: () => []
};
