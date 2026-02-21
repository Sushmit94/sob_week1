"use strict";
/**
 * Express API server.
 * Serves the web UI and API endpoints.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const health_1 = __importDefault(require("./routes/health"));
const analyze_1 = __importDefault(require("./routes/analyze"));
const app = (0, express_1.default)();
const PORT = parseInt(process.env.PORT || '3000', 10);
// Middleware
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
// Static files (Web UI)
app.use(express_1.default.static(path_1.default.join(__dirname, '..', 'web', 'public')));
// API routes
app.use('/api/health', health_1.default);
app.use('/api/analyze', analyze_1.default);
// SPA fallback — serve index.html for non-API routes
app.get('*', (_req, res) => {
    res.sendFile(path_1.default.join(__dirname, '..', 'web', 'public', 'index.html'));
});
// Start server
app.listen(PORT, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${PORT}`);
});
exports.default = app;
//# sourceMappingURL=server.js.map