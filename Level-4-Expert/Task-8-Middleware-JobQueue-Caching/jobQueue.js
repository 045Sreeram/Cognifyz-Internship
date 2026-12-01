const crypto = require('node:crypto');

/**
 * Asynchronous background job queue supporting retries and job progress tracking.
 * Designed with a worker-handler interface compatible with Redis/BullMQ adapters.
 */
class BackgroundJobQueue {
  constructor() {
    this.jobs = new Map();
    this.pendingIds = [];
    this.handlers = new Map();
    this.isProcessing = false;
  }

  registerHandler(type, handlerFn) {
    this.handlers.set(type, handlerFn);
  }

  enqueue(type, payload = {}, { maxRetries = 2 } = {}) {
    if (!this.handlers.has(type)) {
      throw new Error(`No background worker registered for job type "${type}"`);
    }

    const job = {
      id: crypto.randomUUID().slice(0, 8),
      type,
      payload,
      status: 'queued',
      progress: 0,
      attempts: 0,
      maxRetries,
      result: null,
      error: null,
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    this.jobs.set(job.id, job);
    this.pendingIds.push(job.id);
    setImmediate(() => this.#drain());
    return job;
  }

  getJob(id) {
    return this.jobs.get(id) || null;
  }

  listJobs() {
    return Array.from(this.jobs.values()).reverse();
  }

  async #drain() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      while (this.pendingIds.length > 0) {
        const id = this.pendingIds.shift();
        const job = this.jobs.get(id);
        if (!job) continue;

        const handler = this.handlers.get(job.type);
        job.status = 'processing';
        job.attempts += 1;

        try {
          const result = await handler(job.payload, (pct) => {
            job.progress = pct;
          });
          job.progress = 100;
          job.status = 'completed';
          job.result = result;
          job.completedAt = new Date().toISOString();
        } catch (err) {
          if (job.attempts <= job.maxRetries) {
            job.status = 'retrying';
            job.error = err.message;
            this.pendingIds.push(job.id);
          } else {
            job.status = 'failed';
            job.error = err.message;
            job.completedAt = new Date().toISOString();
          }
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }
}

module.exports = { BackgroundJobQueue };
