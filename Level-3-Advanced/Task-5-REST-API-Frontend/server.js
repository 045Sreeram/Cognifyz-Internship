const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3005;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let nextId = 3;
const projects = [
  {
    id: 1,
    title: 'Portfolio Analytics Dashboard',
    category: 'Frontend',
    status: 'Completed',
    priority: 'High',
    description: 'Responsive metrics UI built with semantic HTML and CSS Grid.',
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    title: 'Inventory REST Microservice',
    category: 'Backend',
    status: 'In Progress',
    priority: 'Medium',
    description: 'CRUD JSON API with validation and status filtering.',
    updatedAt: new Date().toISOString()
  }
];

function validateProjectPayload(body, isPartial = false) {
  const errors = [];
  if (!isPartial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 3) {
      errors.push('Title must be at least 3 characters.');
    }
  }
  if (!isPartial || body.category !== undefined) {
    if (!['Frontend', 'Backend', 'Full Stack', 'DevOps'].includes(body.category)) {
      errors.push('Category must be Frontend, Backend, Full Stack, or DevOps.');
    }
  }
  if (body.status !== undefined && !['Planned', 'In Progress', 'Completed'].includes(body.status)) {
    errors.push('Invalid status value.');
  }
  if (body.priority !== undefined && !['Low', 'Medium', 'High'].includes(body.priority)) {
    errors.push('Invalid priority value.');
  }
  return errors;
}

// GET all projects (with optional status & search query filters)
app.get('/api/projects', (req, res) => {
  const { status, search } = req.query;
  let result = [...projects];

  if (status && status !== 'All') {
    result = result.filter((p) => p.status === status);
  }
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter(
      (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }

  res.json({ count: result.length, data: result });
});

// GET single project by ID
app.get('/api/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const project = projects.find((p) => p.id === id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  return res.json({ data: project });
});

// POST create new project
app.post('/api/projects', (req, res) => {
  const errors = validateProjectPayload(req.body, false);
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  const created = {
    id: nextId++,
    title: req.body.title.trim(),
    category: req.body.category,
    status: req.body.status || 'Planned',
    priority: req.body.priority || 'Medium',
    description: (req.body.description || '').trim(),
    updatedAt: new Date().toISOString()
  };

  projects.unshift(created);
  return res.status(201).json({ message: 'Project created', data: created });
});

// PUT replace/update project
app.put('/api/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = projects.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const errors = validateProjectPayload(req.body, false);
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  projects[index] = {
    id,
    title: req.body.title.trim(),
    category: req.body.category,
    status: req.body.status || 'Planned',
    priority: req.body.priority || 'Medium',
    description: (req.body.description || '').trim(),
    updatedAt: new Date().toISOString()
  };

  return res.json({ message: 'Project updated', data: projects[index] });
});

// PATCH partial update (e.g., toggle status)
app.patch('/api/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const project = projects.find((p) => p.id === id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const errors = validateProjectPayload(req.body, true);
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  if (req.body.title !== undefined) project.title = req.body.title.trim();
  if (req.body.category !== undefined) project.category = req.body.category;
  if (req.body.status !== undefined) project.status = req.body.status;
  if (req.body.priority !== undefined) project.priority = req.body.priority;
  if (req.body.description !== undefined) project.description = req.body.description.trim();
  project.updatedAt = new Date().toISOString();

  return res.json({ message: 'Project patched', data: project });
});

// DELETE project
app.delete('/api/projects/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = projects.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const [removed] = projects.splice(index, 1);
  return res.json({ message: 'Project deleted', data: removed });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Task 5 REST API & Frontend running at http://localhost:${PORT}`);
  });
}

module.exports = app;
