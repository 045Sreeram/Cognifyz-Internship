const form = document.getElementById('projectForm');
const editIdEl = document.getElementById('editId');
const titleEl = document.getElementById('title');
const categoryEl = document.getElementById('category');
const priorityEl = document.getElementById('priority');
const statusEl = document.getElementById('status');
const descriptionEl = document.getElementById('description');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formTitle = document.getElementById('formTitle');
const apiMessage = document.getElementById('apiMessage');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');

function setMessage(text, isError = false) {
  apiMessage.textContent = text;
  apiMessage.className = 'api-message ' + (isError ? 'error' : 'ok');
}

async function fetchProjects() {
  const params = new URLSearchParams();
  if (statusFilter.value !== 'All') params.set('status', statusFilter.value);
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

  const res = await fetch(`/api/projects?${params.toString()}`);
  const json = await res.json();
  document.getElementById('recordCount').textContent = json.count;
  renderProjects(json.data);
}

function renderProjects(items) {
  const container = document.getElementById('projectsContainer');
  container.innerHTML = '';

  if (items.length === 0) {
    container.innerHTML = '<p class="muted">No projects found matching your filter.</p>';
    return;
  }

  items.forEach((project) => {
    const card = document.createElement('article');
    card.className = 'project-card';

    const top = document.createElement('div');
    top.className = 'project-top';

    const h3 = document.createElement('strong');
    h3.textContent = `#${project.id} ${project.title}`;

    const badges = document.createElement('div');
    badges.className = 'badges';

    const statusBadge = document.createElement('span');
    statusBadge.className =
      'badge ' +
      (project.status === 'Completed'
        ? 'completed'
        : project.status === 'In Progress'
          ? 'progress'
          : '');
    statusBadge.textContent = project.status;

    const catBadge = document.createElement('span');
    catBadge.className = 'badge';
    catBadge.textContent = `${project.category} • ${project.priority}`;

    badges.append(statusBadge, catBadge);
    top.append(h3, badges);

    const desc = document.createElement('p');
    desc.className = 'muted';
    desc.style.marginTop = '8px';
    desc.textContent = project.description || 'No description provided.';

    const actions = document.createElement('div');
    actions.className = 'project-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-success';
    toggleBtn.textContent = project.status === 'Completed' ? 'Mark In Progress' : 'Mark Completed';
    toggleBtn.addEventListener('click', () => patchStatus(project));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-outline';
    editBtn.textContent = 'Edit (PUT)';
    editBtn.addEventListener('click', () => loadIntoForm(project));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteProject(project.id));

    actions.append(toggleBtn, editBtn, delBtn);
    card.append(top, desc, actions);
    container.appendChild(card);
  });
}

function loadIntoForm(project) {
  editIdEl.value = project.id;
  titleEl.value = project.title;
  categoryEl.value = project.category;
  priorityEl.value = project.priority;
  statusEl.value = project.status;
  descriptionEl.value = project.description;
  formTitle.textContent = `Edit Project #${project.id}`;
  submitBtn.textContent = 'Update via PUT';
  cancelEditBtn.hidden = false;
}

function resetFormMode() {
  editIdEl.value = '';
  form.reset();
  formTitle.textContent = 'Create Project';
  submitBtn.textContent = 'Create via POST';
  cancelEditBtn.hidden = true;
}

async function patchStatus(project) {
  const nextStatus = project.status === 'Completed' ? 'In Progress' : 'Completed';
  const res = await fetch(`/api/projects/${project.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: nextStatus })
  });
  if (res.ok) {
    setMessage(`Updated #${project.id} status to "${nextStatus}".`);
    fetchProjects();
  }
}

async function deleteProject(id) {
  const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
  if (res.ok) {
    setMessage(`Deleted project #${id}.`);
    if (Number(editIdEl.value) === id) resetFormMode();
    fetchProjects();
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    title: titleEl.value,
    category: categoryEl.value,
    priority: priorityEl.value,
    status: statusEl.value,
    description: descriptionEl.value
  };

  const id = editIdEl.value;
  const res = await fetch(id ? `/api/projects/${id}` : '/api/projects', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const json = await res.json();
  if (!res.ok) {
    setMessage((json.details && json.details.join(' ')) || json.error, true);
    return;
  }

  setMessage(id ? `Project #${id} updated.` : `Created project #${json.data.id}.`);
  resetFormMode();
  fetchProjects();
});

cancelEditBtn.addEventListener('click', resetFormMode);
document.getElementById('refreshBtn').addEventListener('click', fetchProjects);
searchInput.addEventListener('input', fetchProjects);
statusFilter.addEventListener('change', fetchProjects);

fetchProjects();
