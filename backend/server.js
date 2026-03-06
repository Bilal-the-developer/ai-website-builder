const path = require('path');
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const generateRoutes = require('./routes/generateRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Built-in middleware for JSON parsing and serving frontend files.
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/health', (_, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api', generateRoutes);

// Friendly route aliases.
app.get('/', (_, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/dashboard', (_, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'dashboard.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 AI Website Builder server running at http://localhost:${PORT}`);
});
