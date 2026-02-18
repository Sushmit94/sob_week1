/**
 * Express API server.
 * Serves the web UI and API endpoints.
 */

import express from 'express';
import path from 'path';
import healthRouter from './routes/health';
import analyzeRouter from './routes/analyze';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files (Web UI)
app.use(express.static(path.join(__dirname, '..', 'web', 'public')));

// API routes
app.use('/api/health', healthRouter);
app.use('/api/analyze', analyzeRouter);

// SPA fallback — serve index.html for non-API routes
app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'web', 'public', 'index.html'));
});

// Start server
app.listen(PORT, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${PORT}`);
});

export default app;
