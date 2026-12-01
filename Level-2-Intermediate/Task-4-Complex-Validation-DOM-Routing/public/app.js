(function () {
  const state = {
    skills: ['JavaScript', 'Express'],
    profiles: [],
    tasks: [
      { id: 1, title: 'Implement password strength meter', priority: 'High', completed: true },
      { id: 2, title: 'Build client-side hash router', priority: 'Medium', completed: false }
    ],
    taskFilter: 'all'
  };

  // --- Client-Side Hash Router ---
  const validRoutes = ['/overview', '/register', '/workspace', '/summary'];

  function getRouteFromHash() {
    const raw = window.location.hash.replace(/^#/, '');
    return raw || '/overview';
  }

  function navigateTo(route) {
    const normalized = validRoutes.includes(route) ? route : '/404';
    document.querySelectorAll('.route-view').forEach((view) => {
      view.hidden = view.dataset.view !== normalized;
    });
    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === route);
    });
    const routeBadge = document.getElementById('currentRouteBadge');
    if (routeBadge) routeBadge.textContent = route;
    updateOverviewStats();
  }

  window.addEventListener('hashchange', () => navigateTo(getRouteFromHash()));

  // --- Toast Helper ---
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  // --- Theme Toggle ---
  document.getElementById('themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    showToast(document.body.classList.contains('dark-theme') ? 'Dark theme enabled' : 'Light theme enabled');
  });

  // --- Password Strength Evaluator ---
  function evaluatePassword(pwd) {
    const rules = {
      length: pwd.length >= 8,
      upper: /[A-Z]/.test(pwd),
      lower: /[a-z]/.test(pwd),
      digit: /[0-9]/.test(pwd),
      special: /[!@#$%^&*(),.?":{}|<>_\-+]/.test(pwd)
    };
    const score = Object.values(rules).filter(Boolean).length;
    return { rules, score };
  }

  const form = document.getElementById('complexForm');
  const usernameEl = document.getElementById('username');
  const emailEl = document.getElementById('email');
  const urlEl = document.getElementById('portfolioUrl');
  const roleEl = document.getElementById('role');
  const teamSizeGroup = document.getElementById('teamSizeGroup');
  const teamSizeEl = document.getElementById('teamSize');
  const passwordEl = document.getElementById('password');
  const confirmEl = document.getElementById('confirmPassword');

  function setFieldStatus(input, feedbackId, isValid, message) {
    const fb = document.getElementById(feedbackId);
    input.classList.toggle('valid', isValid);
    input.classList.toggle('invalid', !isValid);
    fb.textContent = message;
    fb.className = 'field-feedback ' + (isValid ? 'ok' : 'error');
    return isValid;
  }

  function validateUsername() {
    const val = usernameEl.value.trim();
    const ok = /^[a-zA-Z0-9_]{4,20}$/.test(val);
    return setFieldStatus(
      usernameEl,
      'feedback-username',
      ok,
      ok ? 'Valid username format' : 'Use 4-20 letters, numbers, or underscores'
    );
  }

  function validateEmail() {
    const val = emailEl.value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    return setFieldStatus(
      emailEl,
      'feedback-email',
      ok,
      ok ? 'Valid email address' : 'Enter a valid email address'
    );
  }

  function validateUrl() {
    const val = urlEl.value.trim();
    if (!val) {
      return setFieldStatus(urlEl, 'feedback-portfolioUrl', false, 'Portfolio URL is required');
    }
    try {
      const parsed = new URL(val);
      const ok = parsed.protocol === 'http:' || parsed.protocol === 'https:';
      return setFieldStatus(urlEl, 'feedback-portfolioUrl', ok, ok ? 'Valid URL' : 'Use http:// or https://');
    } catch {
      return setFieldStatus(urlEl, 'feedback-portfolioUrl', false, 'Invalid URL format');
    }
  }

  function validateTeamSize() {
    if (roleEl.value !== 'team_lead') return true;
    const size = Number(teamSizeEl.value);
    const ok = Number.isInteger(size) && size >= 2 && size <= 20;
    return setFieldStatus(teamSizeEl, 'feedback-teamSize', ok, ok ? 'Valid team size' : 'Enter a number from 2 to 20');
  }

  function updatePasswordUI() {
    const pwd = passwordEl.value;
    const { rules, score } = evaluatePassword(pwd);

    document.querySelectorAll('#passwordChecklist li').forEach((li) => {
      li.classList.toggle('passed', Boolean(rules[li.dataset.rule]));
    });

    const bar = document.getElementById('strengthBar');
    const label = document.getElementById('strengthLabel');
    const levels = [
      { width: '0%', color: '#cbd5e1', text: 'Empty' },
      { width: '20%', color: '#ef4444', text: 'Very Weak' },
      { width: '40%', color: '#f97316', text: 'Weak' },
      { width: '60%', color: '#f59e0b', text: 'Fair' },
      { width: '80%', color: '#3b82f6', text: 'Strong' },
      { width: '100%', color: '#10b981', text: 'Very Strong' }
    ];
    const current = pwd.length === 0 ? levels[0] : levels[score];
    bar.style.width = current.width;
    bar.style.backgroundColor = current.color;
    label.textContent = `Strength: ${current.text}`;
    passwordEl.classList.toggle('valid', score >= 4);
    passwordEl.classList.toggle('invalid', pwd.length > 0 && score < 4);
    return score >= 4;
  }

  function validateConfirmPassword() {
    const ok = confirmEl.value.length > 0 && confirmEl.value === passwordEl.value;
    return setFieldStatus(
      confirmEl,
      'feedback-confirmPassword',
      ok,
      ok ? 'Passwords match' : 'Passwords do not match'
    );
  }

  // --- Live Preview DOM Updates ---
  function updateLivePreview() {
    const uname = usernameEl.value.trim() || 'username';
    document.getElementById('previewAvatar').textContent = uname[0].toUpperCase();
    document.getElementById('previewUsername').textContent = `@${uname}`;
    document.getElementById('previewEmail').textContent = emailEl.value.trim() || 'email@example.com';
    document.getElementById('previewRole').textContent = roleEl.options[roleEl.selectedIndex].text;
    document.getElementById('previewUrl').textContent = urlEl.value.trim() || 'No portfolio URL';

    const previewSkills = document.getElementById('previewSkills');
    previewSkills.innerHTML = '';
    state.skills.forEach((s) => {
      const span = document.createElement('span');
      span.className = 'chip';
      span.textContent = s;
      previewSkills.appendChild(span);
    });
  }

  function renderSkillChips() {
    const container = document.getElementById('skillChips');
    container.innerHTML = '';
    state.skills.forEach((skill, idx) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = skill + ' ';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '×';
      btn.setAttribute('aria-label', `Remove ${skill}`);
      btn.addEventListener('click', () => {
        state.skills.splice(idx, 1);
        renderSkillChips();
        updateLivePreview();
      });
      chip.appendChild(btn);
      container.appendChild(chip);
    });
    updateLivePreview();
  }

  document.getElementById('addSkillBtn').addEventListener('click', () => {
    const input = document.getElementById('skillInput');
    const val = input.value.trim();
    if (val && !state.skills.includes(val)) {
      state.skills.push(val);
      input.value = '';
      renderSkillChips();
    }
  });

  document.getElementById('togglePasswordBtn').addEventListener('click', (e) => {
    const isHidden = passwordEl.type === 'password';
    passwordEl.type = isHidden ? 'text' : 'password';
    e.target.textContent = isHidden ? 'Hide' : 'Show';
  });

  roleEl.addEventListener('change', () => {
    teamSizeGroup.hidden = roleEl.value !== 'team_lead';
    updateLivePreview();
  });

  usernameEl.addEventListener('input', () => { validateUsername(); updateLivePreview(); });
  emailEl.addEventListener('input', () => { validateEmail(); updateLivePreview(); });
  urlEl.addEventListener('input', () => { validateUrl(); updateLivePreview(); });
  teamSizeEl.addEventListener('input', validateTeamSize);
  passwordEl.addEventListener('input', () => {
    updatePasswordUI();
    if (confirmEl.value) validateConfirmPassword();
  });
  confirmEl.addEventListener('input', validateConfirmPassword);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const checks = [
      validateUsername(),
      validateEmail(),
      validateUrl(),
      validateTeamSize(),
      updatePasswordUI(),
      validateConfirmPassword()
    ];

    if (checks.includes(false)) {
      showToast('Please fix validation errors before saving.');
      return;
    }

    state.profiles.unshift({
      username: usernameEl.value.trim(),
      email: emailEl.value.trim(),
      portfolioUrl: urlEl.value.trim(),
      role: roleEl.options[roleEl.selectedIndex].text,
      skills: [...state.skills],
      createdAt: new Date().toLocaleTimeString()
    });

    renderSavedProfiles();
    updateOverviewStats();
    showToast('Profile validated and saved! Redirecting to summary...');
    window.location.hash = '#/summary';
  });

  // --- Dynamic DOM Task Workspace ---
  function renderTasks() {
    const list = document.getElementById('dynamicTaskList');
    list.innerHTML = '';

    const filtered = state.tasks.filter((t) => {
      if (state.taskFilter === 'active') return !t.completed;
      if (state.taskFilter === 'completed') return t.completed;
      return true;
    });

    if (filtered.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'muted small';
      empty.textContent = 'No milestones match this filter.';
      list.appendChild(empty);
      return;
    }

    filtered.forEach((task) => {
      const li = document.createElement('li');
      li.className = 'task-item' + (task.completed ? ' done' : '');

      const left = document.createElement('div');
      left.className = 'task-left';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = task.completed;
      cb.addEventListener('change', () => {
        task.completed = cb.checked;
        renderTasks();
        updateOverviewStats();
      });

      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = `${task.title} [${task.priority}]`;

      left.appendChild(cb);
      left.appendChild(title);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-outline';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        state.tasks = state.tasks.filter((item) => item.id !== task.id);
        renderTasks();
        updateOverviewStats();
        showToast('Milestone removed');
      });

      li.appendChild(left);
      li.appendChild(delBtn);
      list.appendChild(li);
    });
  }

  document.getElementById('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('taskTitleInput');
    const priority = document.getElementById('taskPrioritySelect').value;
    const title = input.value.trim();
    if (!title) return;

    state.tasks.unshift({
      id: Date.now(),
      title,
      priority,
      completed: false
    });
    input.value = '';
    renderTasks();
    updateOverviewStats();
    showToast('Milestone added to DOM');
  });

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.taskFilter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.remove('active-filter'));
      btn.classList.add('active-filter');
      renderTasks();
    });
  });

  function renderSavedProfiles() {
    const container = document.getElementById('savedProfilesList');
    container.innerHTML = '';
    if (state.profiles.length === 0) {
      container.innerHTML = '<p class="muted small">No profiles saved yet. Complete the Validation Lab form first.</p>';
      return;
    }

    state.profiles.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'profile-item';

      const title = document.createElement('strong');
      title.textContent = `@${p.username}`;
      const email = document.createElement('p');
      email.className = 'small muted';
      email.textContent = p.email;
      const role = document.createElement('p');
      role.className = 'small';
      role.textContent = p.role;
      const url = document.createElement('p');
      url.className = 'small muted';
      url.textContent = p.portfolioUrl;
      const skills = document.createElement('p');
      skills.className = 'small';
      skills.textContent = `Skills: ${p.skills.join(', ') || 'None'}`;
      const ts = document.createElement('small');
      ts.className = 'muted';
      ts.textContent = `Saved at ${p.createdAt}`;

      card.append(title, email, role, url, skills, ts);
      container.appendChild(card);
    });
  }

  function updateOverviewStats() {
    document.getElementById('overviewProfilesCount').textContent = String(state.profiles.length);
    document.getElementById('overviewTasksCount').textContent = String(state.tasks.filter((t) => !t.completed).length);
  }

  // Initialize app
  renderSkillChips();
  renderTasks();
  renderSavedProfiles();
  navigateTo(getRouteFromHash());
})();
