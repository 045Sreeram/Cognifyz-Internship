async function refreshStats() {
  const res = await fetch('/api/cache/stats');
  const stats = await res.json();
  document.getElementById('cacheStatsBadge').textContent =
    `Hit Rate: ${stats.hitRate} (${stats.hits}H / ${stats.misses}M)`;
}

async function refreshJobs() {
  const res = await fetch('/api/jobs');
  const json = await res.json();
  document.getElementById('jobsOutput').textContent = JSON.stringify(json.jobs, null, 2);
}

async function refreshLogs() {
  const res = await fetch('/api/logs');
  const json = await res.json();
  document.getElementById('logsOutput').textContent = JSON.stringify(json.logs.slice(0, 10), null, 2);
}

document.getElementById('fetchAnalyticsBtn').addEventListener('click', async () => {
  const bucket = document.getElementById('bucketSelect').value;
  const t0 = performance.now();
  const res = await fetch(`/api/analytics?bucket=${bucket}`);
  const ms = (performance.now() - t0).toFixed(1);
  const json = await res.json();
  document.getElementById('cacheOutput').textContent = JSON.stringify(
    { xCacheHeader: res.headers.get('X-Cache'), clientLatencyMs: ms, ...json },
    null,
    2
  );
  refreshStats();
  refreshLogs();
});

document.getElementById('flushCacheBtn').addEventListener('click', async () => {
  const res = await fetch('/api/cache/flush', { method: 'POST' });
  document.getElementById('cacheOutput').textContent = JSON.stringify(await res.json(), null, 2);
  refreshStats();
});

document.getElementById('enqueueBtn').addEventListener('click', async () => {
  const type = document.getElementById('jobTypeSelect').value;
  await fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, payload: { requestedBy: 'Dashboard UI' } })
  });
  await refreshJobs();
  setTimeout(refreshJobs, 320);
  refreshLogs();
});

document.getElementById('refreshJobsBtn').addEventListener('click', refreshJobs);
document.getElementById('refreshLogsBtn').addEventListener('click', refreshLogs);

refreshStats();
refreshJobs();
refreshLogs();
