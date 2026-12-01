const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3001;

// Configure EJS as the server-side template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Parse URL-encoded HTML form submissions
app.use(express.urlencoded({ extended: true }));

// Recent submissions kept in memory for SSR display
const recentSubmissions = [];

app.get('/', (req, res) => {
  res.render('index', {
    title: 'Task 1: HTML Structure & Server-Side Rendering',
    submissions: recentSubmissions
  });
});

app.post('/submit', (req, res) => {
  const { fullName, email, track, experience, message } = req.body;

  const submission = {
    id: recentSubmissions.length + 1,
    fullName: (fullName || '').trim() || 'Anonymous Intern',
    email: (email || '').trim() || 'not-provided@example.com',
    track: track || 'Full Stack Development',
    experience: experience || 'Beginner',
    message: (message || '').trim() || 'No additional notes provided.',
    submittedAt: new Date().toLocaleString()
  };

  recentSubmissions.unshift(submission);

  res.render('result', {
    title: 'Submission Confirmed',
    submission
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Task 1 server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
