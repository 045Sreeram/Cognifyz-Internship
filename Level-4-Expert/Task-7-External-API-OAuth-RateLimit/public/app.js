const ratePill = document.getElementById('ratePill');

function updateRateBadge(res) {
  const limit = res.headers.get('X-RateLimit-Limit');
  const rem = res.headers.get('X-RateLimit-Remaining');
  if (limit && rem !== null) {
    ratePill.textContent = `Rate Limit: ${rem} / ${limit} remaining`;
  }
}

function base64Url(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function generatePkce() {
  const random = crypto.getRandomValues(new Uint8Array(32));
  const verifier = base64Url(random);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64Url(digest);
  return { verifier, challenge };
}

document.getElementById('oauthBtn').addEventListener('click', async () => {
  const out = document.getElementById('oauthOutput');
  const { verifier, challenge } = await generatePkce();
  const clientId = 'cognifyz-web-client';

  const authRes = await fetch(
    `/oauth/authorize?client_id=${clientId}&code_challenge=${challenge}&scope=read:profile`
  );
  const { code } = await authRes.json();

  const tokenRes = await fetch('/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, client_id: clientId, code_verifier: verifier })
  });
  const tokenData = await tokenRes.json();

  const profileRes = await fetch('/api/oauth/profile', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` }
  });
  updateRateBadge(profileRes);
  const profile = await profileRes.json();
  out.textContent = JSON.stringify({ pkceVerified: true, tokenScope: tokenData.scope, profile }, null, 2);
});

document.getElementById('weatherBtn').addEventListener('click', async () => {
  const city = document.getElementById('cityInput').value;
  const res = await fetch(`/api/external/weather?city=${encodeURIComponent(city)}`);
  updateRateBadge(res);
  document.getElementById('externalOutput').textContent = JSON.stringify(await res.json(), null, 2);
});

document.getElementById('githubBtn').addEventListener('click', async () => {
  const user = document.getElementById('githubInput').value;
  const res = await fetch(`/api/external/github/${encodeURIComponent(user)}`);
  updateRateBadge(res);
  document.getElementById('externalOutput').textContent = JSON.stringify(await res.json(), null, 2);
});

document.getElementById('burstBtn').addEventListener('click', async () => {
  const results = [];
  for (let i = 0; i < 5; i += 1) {
    const res = await fetch('/api/external/weather?city=Bengaluru');
    updateRateBadge(res);
    results.push({ call: i + 1, status: res.status, remaining: res.headers.get('X-RateLimit-Remaining') });
  }
  document.getElementById('errorOutput').textContent = JSON.stringify(results, null, 2);
});

document.getElementById('errBtn').addEventListener('click', async () => {
  const res = await fetch('/api/debug/error');
  updateRateBadge(res);
  document.getElementById('errorOutput').textContent = JSON.stringify(await res.json(), null, 2);
});
