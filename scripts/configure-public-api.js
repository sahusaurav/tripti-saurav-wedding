const fs = require('node:fs');
const path = require('node:path');

const value = process.env.WEDDING_API_BASE_URL;
if (!value) throw new Error('WEDDING_API_BASE_URL must be configured before publishing to Pages.');

const api = new URL(value);
if (api.protocol !== 'https:' || api.pathname !== '/' || api.search || api.hash) {
  throw new Error('WEDDING_API_BASE_URL must be an HTTPS origin without a path, query, or fragment.');
}

const file = path.join(__dirname, '..', 'public', 'js', 'content', 'invitation.js');
const source = fs.readFileSync(file, 'utf8');
const updated = source.replace("apiBaseUrl: '',", `apiBaseUrl: ${JSON.stringify(api.origin)},`);
if (updated === source) throw new Error('Could not locate the invitation API origin setting.');
fs.writeFileSync(file, updated);
