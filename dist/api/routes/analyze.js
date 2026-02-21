"use strict";
/**
 * Analyze routes.
 * POST /api/analyze — JSON fixture or raw hex
 * POST /api/analyze/block — Block file upload (blk.dat, rev.dat, xor.dat)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const analyzeController_1 = require("../controllers/analyzeController");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
router.post('/', analyzeController_1.handleAnalyze);
router.post('/block', upload.fields([
    { name: 'blk', maxCount: 1 },
    { name: 'rev', maxCount: 1 },
    { name: 'xor', maxCount: 1 },
]), analyzeController_1.handleAnalyzeBlock);
exports.default = router;
//# sourceMappingURL=analyze.js.map