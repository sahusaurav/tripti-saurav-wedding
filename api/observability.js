const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');

function createRequestObservability({ logger = console.log } = {}) {
  const startedAt = Date.now();
  const counts = { requests: 0, serverErrors: 0 };

  function middleware(req, res, next) {
    const requestId = randomUUID();
    const requestStart = performance.now();
    const path = redactPath(req.path);
    res.set('X-Request-ID', requestId);
    res.on('finish', () => {
      if (!req.path.startsWith('/api/')) return;
      counts.requests += 1;
      if (res.statusCode >= 500) counts.serverErrors += 1;
      logger(JSON.stringify({
        event: 'http_request',
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Number((performance.now() - requestStart).toFixed(1))
      }));
    });
    next();
  }

  function snapshot() {
    return {
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      apiRequests: counts.requests,
      serverErrors: counts.serverErrors
    };
  }

  return { middleware, snapshot };
}

function redactPath(path) {
  return path.replace(/^\/api\/rsvp\/[^/]+$/, '/api/rsvp/:lookupCode');
}

module.exports = { createRequestObservability, redactPath };
