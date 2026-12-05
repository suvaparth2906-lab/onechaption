require('dotenv').config();
const express = require('express');
const cors = require('cors');

const uploadRoutes = require('./src/routes/upload');
const captionRoutes = require('./src/routes/captions');
const templateRoutes = require('./src/routes/templates');
const downloadRoutes = require('./src/routes/download');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'onechaption-backend' });
});

app.use('/api/upload', uploadRoutes);
app.use('/api/captions', captionRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/download', downloadRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// Global error handler — never crash on unhandled route errors
app.use((err, _req, res, _next) => {
  console.error('[UnhandledError]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error.',
  });
});

app.listen(PORT, () => {
  console.log(`OneChaption backend running on port ${PORT}`);
});
