const crypto = require('node:crypto');

function createRequestPipeline(maxLogEntries = 50) {
  const logs = [];

  function requestContext(req, res, next) {
    const requestId = crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  }

  function requestLogger(req, res, next) {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      const entry = {
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        cache: res.getHeader('X-Cache') || 'N/A',
        timestamp: new Date().toISOString()
      };
      logs.unshift(entry);
      if (logs.length > maxLogEntries) logs.pop();
    });
    next();
  }

  function getLogs() {
    return logs;
  }

  return { requestContext, requestLogger, getLogs };
}

module.exports = { createRequestPipeline };
