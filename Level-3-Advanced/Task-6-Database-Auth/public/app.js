const TOKEN_KEY = 'cognifyz_task6_token';
const statusMsg = document.getElementById('statusMsg');
const authSection = document.getElementById('authSection');
const appSection = document.getElementById('appSection');
const userBar = document.getElementById('userBar');
const userLabel = document.getElementById('userLabel');

function setStatus(text, isError = false) {
  statusMsg.textContent = text;
  statusMsg.className = 'status-msg ' + (isError ? 'error' : 'ok');
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json;
}

async function syncSession() {
  const token = getToken();
  if (!token) {
    authSection.hidden = false;
    appSection.hidden = true;
    userBar.hidden = true;
    return;
  }

  try {
    const { user } = await apiFetch('/api/auth/me');
    userLabel.textContent = `${user.name} (${user.email})`;
    authSection.hidden = true;
    appSection.hidden = false;
    userBar.hidden = false;
    await loadSubmissions();
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    authSection.hidden = false;
    appSection.hidden = true;
    userBar.hidden = true;
  }
}

async function loadSubmissions() {
  const { data } = await apiFetch('/api/submissions');
  const list = document.getElementById('submissionsList');
  list.innerHTML = '';

  if (data.length === 0) {
    list.innerHTML = '<p style="color:#64748b;font-size:14px;">No database entries yet.</p>';
    return;
  }

  data.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'sub-card';

    const title = document.createElement('strong');
    title.textContent = `#${item.id} ${item.project_title} (${item.track})`;

    const summary = document.createElement('p');
    summary.style.margin = '6px 0';
    summary.style.fontSize = '13px';
    summary.textContent = item.summary;

    const meta = document.createElement('small');
    meta.style.color = '#64748b';
    meta.textContent = `Status: ${item.status}`;

    const actions = document.createElement('div');
    actions.className = 'sub-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-outline';
    toggleBtn.textContent = item.status === 'Verified' ? 'Set Submitted' : 'Mark Verified';
    toggleBtn.addEventListener('click', async () => {
      await apiFetch(`/api/submissions/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: item.status === 'Verified' ? 'Submitted' : 'Verified' })
      });
      await loadSubmissions();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      await apiFetch(`/api/submissions/${item.id}`, { method: 'DELETE' });
      setStatus(`Deleted submission #${item.id}.`);
      await loadSubmissions();
    });

    actions.append(toggleBtn, delBtn);
    card.append(title, summary, meta, actions);
    list.appendChild(card);
  });
}

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value
      })
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    setStatus('Account created and authenticated.');
    await syncSession();
  } catch (err) {
    setStatus(err.message, true);
  }
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
      })
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    setStatus('Signed in successfully.');
    await syncSession();
  } catch (err) {
    setStatus(err.message, true);
  }
});

document.getElementById('submissionForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/submissions', {
      method: 'POST',
      body: JSON.stringify({
        projectTitle: document.getElementById('projectTitle').value,
        track: document.getElementById('track').value,
        summary: document.getElementById('summary').value
      })
    });
    e.target.reset();
    setStatus('Saved record to SQLite database.');
    await loadSubmissions();
  } catch (err) {
    setStatus(err.message, true);
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY);
  setStatus('Logged out.');
  syncSession();
});

syncSession();
