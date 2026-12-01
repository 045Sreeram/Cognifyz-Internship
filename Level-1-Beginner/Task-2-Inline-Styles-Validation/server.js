const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3002;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));

// Temporary server-side storage for validated registrations
const validatedStore = [];

/**
 * Validates submitted form fields on the server.
 * Returns an array of validation error messages.
 */
function validateFormData(body) {
  const errors = [];
  const fullName = (body.fullName || '').trim();
  const email = (body.email || '').trim();
  const age = Number(body.age);
  const phone = (body.phone || '').trim();
  const track = (body.track || '').trim();
  const hoursPerWeek = Number(body.hoursPerWeek);
  const terms = body.terms;

  if (fullName.length < 3) {
    errors.push('Full Name must be at least 3 characters long.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please provide a valid email address.');
  }
  if (!Number.isInteger(age) || age < 16 || age > 99) {
    errors.push('Age must be a whole number between 16 and 99.');
  }
  if (!/^\+?[0-9\-\s]{7,15}$/.test(phone)) {
    errors.push('Phone number must contain 7 to 15 digits.');
  }
  if (!['Full Stack', 'Frontend', 'Backend', 'UI/UX'].includes(track)) {
    errors.push('Please select a valid internship track.');
  }
  if (Number.isNaN(hoursPerWeek) || hoursPerWeek < 5 || hoursPerWeek > 40) {
    errors.push('Weekly commitment must be between 5 and 40 hours.');
  }
  if (terms !== 'on') {
    errors.push('You must agree to the internship academic integrity terms.');
  }

  return errors;
}

app.get('/', (req, res) => {
  res.render('index', {
    errors: [],
    successMessage: null,
    formData: {},
    records: validatedStore
  });
});

app.post('/register', (req, res) => {
  const errors = validateFormData(req.body);

  if (errors.length > 0) {
    return res.status(400).render('index', {
      errors,
      successMessage: null,
      formData: req.body,
      records: validatedStore
    });
  }

  const skills = Array.isArray(req.body.skills)
    ? req.body.skills
    : req.body.skills
      ? [req.body.skills]
      : [];

  const record = {
    id: validatedStore.length + 1,
    fullName: req.body.fullName.trim(),
    email: req.body.email.trim().toLowerCase(),
    age: Number(req.body.age),
    phone: req.body.phone.trim(),
    track: req.body.track,
    mode: req.body.mode || 'Remote',
    hoursPerWeek: Number(req.body.hoursPerWeek),
    skills,
    bio: (req.body.bio || '').trim(),
    createdAt: new Date().toISOString()
  };

  validatedStore.unshift(record);

  return res.status(201).render('index', {
    errors: [],
    successMessage: `Registration #${record.id} for ${record.fullName} passed server-side validation and was stored.`,
    formData: {},
    records: validatedStore
  });
});

app.post('/clear', (req, res) => {
  validatedStore.length = 0;
  res.redirect('/');
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Task 2 server running at http://localhost:${PORT}`);
  });
}

module.exports = { app, validateFormData, validatedStore };
