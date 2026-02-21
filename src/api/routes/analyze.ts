/**
 * Analyze routes.
 * POST /api/analyze — JSON fixture or raw hex
 * POST /api/analyze/block — Block file upload (blk.dat, rev.dat, xor.dat)
 */

import { Router } from 'express';
import multer from 'multer';
import { handleAnalyze, handleAnalyzeBlock } from '../controllers/analyzeController';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

router.post('/', handleAnalyze);
router.post(
    '/block',
    upload.fields([
        { name: 'blk', maxCount: 1 },
        { name: 'rev', maxCount: 1 },
        { name: 'xor', maxCount: 1 },
    ]),
    handleAnalyzeBlock
);

export default router;
