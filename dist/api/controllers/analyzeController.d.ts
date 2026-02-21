/**
 * Analyze controller.
 * Handles JSON fixture parsing, raw hex analysis, and block analysis.
 */
import { Request, Response } from 'express';
/**
 * Handle POST /api/analyze
 * Accepts JSON body with:
 *   { raw_tx: "...", prevouts: [...] }   — fixture format
 *   { hex: "..." }                        — raw hex only
 */
export declare function handleAnalyze(req: Request, res: Response): void;
/**
 * Handle POST /api/analyze/block
 * Accepts multipart file upload with fields: blk, rev, xor
 */
export declare function handleAnalyzeBlock(req: Request, res: Response): void;
//# sourceMappingURL=analyzeController.d.ts.map