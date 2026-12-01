const path = require('node:path');
const express = require('express');
const { createDatabase } = require('./db');
const { hashPassword, verifyPassword, signToken, requireAuth } = require('./auth');

function createApp(options = {}) {
  const app = express();
  const db = createDatabase(options.dbPath);

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  // --- Auth Endpoints ---
  app.post('/api/auth/register', (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const createdAt = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, passwordHash, 'intern', createdAt);

    const user = { id: Number(info.lastInsertRowid), name, email, role: 'intern' };
    const token = signToken({ sub: user.id, email: user.email, name: user.name, role: user.role });

    return res.status(201).json({ message: 'User registered', token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken({ sub: user.id, email: user.email, name: user.name, role: user.role });
    return res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  // --- Protected Submissions Endpoints (Database-Backed + Authorization Checks) ---
  app.get('/api/submissions', requireAuth, (req, res) => {
    const rows =
      req.user.role === 'admin'
        ? db
            .prepare(
              `SELECT s.*, u.name AS author_name, u.email AS author_email
               FROM submissions s JOIN users u ON u.id = s.user_id
               ORDER BY s.id DESC`
            )
            .all()
        : db
            .prepare(
              `SELECT s.*, u.name AS author_name, u.email AS author_email
               FROM submissions s JOIN users u ON u.id = s.user_id
               WHERE s.user_id = ?
               ORDER BY s.id DESC`
            )
            .all(req.user.id);

    res.json({ count: rows.length, data: rows });
  });

  app.post('/api/submissions', requireAuth, (req, res) => {
    const projectTitle = String(req.body.projectTitle || '').trim();
    const track = String(req.body.track || 'Full Stack').trim();
    const summary = String(req.body.summary || '').trim();

    if (projectTitle.length < 3 || summary.length < 5) {
      return res.status(400).json({
        error: 'Project title (min 3 chars) and summary (min 5 chars) are required.'
      });
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO submissions (user_id, project_title, track, summary, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'Submitted', ?, ?)`
      )
      .run(req.user.id, projectTitle, track, summary, now, now);

    const created = db.prepare('SELECT * FROM submissions WHERE id = ?').get(Number(result.lastInsertRowid));
    return res.status(201).json({ message: 'Submission saved to SQLite', data: created });
  });

  app.put('/api/submissions/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const record = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    if (!record) {
      return res.status(404).json({ error: 'Submission not found.' });
    }
    if (record.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: you do not own this submission.' });
    }

    const projectTitle = String(req.body.projectTitle || record.project_title).trim();
    const track = String(req.body.track || record.track).trim();
    const summary = String(req.body.summary || record.summary).trim();
    const status = String(req.body.status || record.status).trim();

    db.prepare(
      `UPDATE submissions SET project_title = ?, track = ?, summary = ?, status = ?, updated_at = ? WHERE id = ?`
    ).run(projectTitle, track, summary, status, new Date().toISOString(), id);

    const updated = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    return res.json({ message: 'Submission updated', data: updated });
  });

  app.delete('/api/submissions/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const record = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    if (!record) {
      return res.status(404).json({ error: 'Submission not found.' });
    }
    if (record.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: you cannot delete another user\'s submission.' });
    }

    db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
    return res.json({ message: 'Submission deleted' });
  });

  return { app, db };
}

if (require.main === module) {
  const PORT = process.env.PORT || 3006;
  const { app } = createApp();
  app.listen(PORT, () => {
    console.log(`Task 6 SQLite + Auth server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
