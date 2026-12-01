const path = require('node:path');
const express = require('express');
const { createRequestPipeline } = require('./middleware');
const { ServerCache } = require('./cache');
const { BackgroundJobQueue } = require('./jobQueue');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApp(options = {}) {
  const app = express();
  const pipeline = createRequestPipeline();
  const cache = new ServerCache({
    maxEntries: options.maxCacheEntries || 50,
    defaultTtlMs: options.cacheTtlMs || 15_000
  });
  const queue = new BackgroundJobQueue();

  // Register background worker handlers
  queue.registerHandler('report.generate', async (payload, updateProgress) => {
    updateProgress(30);
    await sleep(options.jobDelayMs ?? 120);
    updateProgress(75);
    await sleep(options.jobDelayMs ?? 120);
    return {
      reportName: payload.name || 'Internship Performance Report',
      rowsProcessed: 1250,
      generatedAt: new Date().toISOString()
    };
  });

  queue.registerHandler('email.digest', async (payload, updateProgress) => {
    updateProgress(50);
    await sleep(options.jobDelayMs ?? 80);
    return {
      recipient: payload.recipient || 'interns@cognifyz.local',
      delivered: true
    };
  });

  // Request processing middleware: body parsing, request ID, logging
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(pipeline.requestContext);
  app.use(pipeline.requestLogger);
  app.use(express.static(path.join(__dirname, 'public')));

  // Cached analytics endpoint (simulates expensive aggregation on cache MISS)
  app.get('/api/analytics', async (req, res) => {
    const bucket = String(req.query.bucket || 'daily');
    const cacheKey = `analytics:${bucket}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json({ cached: true, bucket, data: cached });
    }

    await sleep(options.computeDelayMs ?? 90);
    const computed = {
      bucket,
      activeInterns: bucket === 'weekly' ? 420 : 128,
      completedTasks: bucket === 'weekly' ? 1890 : 412,
      avgScore: 94.6,
      computedAt: new Date().toISOString()
    };

    cache.set(cacheKey, computed);
    res.setHeader('X-Cache', 'MISS');
    return res.json({ cached: false, bucket, data: computed });
  });

  app.get('/api/cache/stats', (_req, res) => {
    res.json(cache.stats());
  });

  app.post('/api/cache/flush', (_req, res) => {
    cache.flush();
    res.json({ message: 'Server cache flushed', stats: cache.stats() });
  });

  // Background job queue endpoints
  app.post('/api/jobs', (req, res) => {
    const { type = 'report.generate', payload = {} } = req.body || {};
    try {
      const job = queue.enqueue(type, payload);
      return res.status(202).json({ message: 'Job enqueued', job });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/jobs', (_req, res) => {
    res.json({ jobs: queue.listJobs() });
  });

  app.get('/api/jobs/:id', (req, res) => {
    const job = queue.getJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    return res.json({ job });
  });

  // Middleware request log inspection
  app.get('/api/logs', (_req, res) => {
    res.json({ logs: pipeline.getLogs() });
  });

  return { app, cache, queue };
}

if (require.main === module) {
  const PORT = process.env.PORT || 3008;
  const { app } = createApp();
  app.listen(PORT, () => {
    console.log(`Task 8 Middleware + Job Queue + Cache server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
