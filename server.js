require('./config/load-env');
const { createApp } = require('./api/app');
const express = require('express');
const { createRequestObservability } = require('./api/observability');

const port = Number(process.env.PORT || 3000);
const weddingApp = createApp();
const observability = createRequestObservability();
const app = express();
app.disable('x-powered-by');
app.use(observability.middleware);
app.get('/api/ops/metrics', (req, res) => {
  const adminToken = process.env.ADMIN_API_TOKEN;
  if (!adminToken) return res.status(503).json({ error: 'Admin access is not configured.' });
  if (req.get('authorization') !== `Bearer ${adminToken}`) return res.status(401).json({ error: 'Authentication required.' });
  return res.json(observability.snapshot());
});
app.use(weddingApp);
app.listen(port, () => console.log(`Wedding invitation and RSVP API live on http://localhost:${port}`));
