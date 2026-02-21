/**
 * Analyze controller.
 * Handles JSON fixture parsing, raw hex analysis, and block analysis.
 */

import { Request, Response } from 'express';
import { hexToBuffer } from '../../utils/hex';
import { parseTransaction } from '../../core/bitcoin/txParser';
import { validateFixture, validateRawHex } from '../../core/validation/fixtureValidator';
import { makeError, ErrorCodes } from '../../core/validation/error';
import { analyzeTransaction } from '../../cli/analyzeTransaction';
import { parseBlock } from '../../core/bitcoin/blockParser';

/**
 * Handle POST /api/analyze
 * Accepts JSON body with:
 *   { raw_tx: "...", prevouts: [...] }   — fixture format
 *   { hex: "..." }                        — raw hex only
 */
export function handleAnalyze(req: Request, res: Response): void {
    try {
        const body = req.body;

        if (!body || typeof body !== 'object') {
            res.status(400).json(makeError(ErrorCodes.INVALID_FIXTURE, 'Request body must be a JSON object'));
            return;
        }

        // Try fixture format first
        if (body.raw_tx) {
            const validation = validateFixture(body);
            if (!validation.ok) {
                res.status(400).json(validation);
                return;
            }

            const fixture = validation.data;
            const rawBuf = hexToBuffer(fixture.raw_tx);
            const tx = parseTransaction(rawBuf);
            const result = analyzeTransaction(tx, fixture.prevouts);
            res.json(result);
            return;
        }

        // Try raw hex format
        if (body.hex) {
            const hexValidation = validateRawHex(body.hex);
            if (!hexValidation.ok) {
                res.status(400).json(hexValidation);
                return;
            }

            const rawBuf = hexToBuffer(hexValidation.data);
            const tx = parseTransaction(rawBuf);

            // Parse prevouts if provided separately
            // Internal prevouts from API bodies might still need mapping if they don't match strict fixture shape
            // For now assuming API callers provide valid prevout shapes if manually calling /analyze
            let prevouts: any[] | undefined;
            if (body.prevouts && Array.isArray(body.prevouts)) {
                prevouts = body.prevouts;
            }

            const result = analyzeTransaction(tx, prevouts);
            res.json(result);
            return;
        }

        res.status(400).json(
            makeError(ErrorCodes.INVALID_FIXTURE, 'Request must contain "raw_tx" or "hex" field')
        );
    } catch (e: any) {
        res.status(500).json(
            makeError(ErrorCodes.PARSE_ERROR, `Analysis failed: ${e.message}`)
        );
    }
}

/**
 * Handle POST /api/analyze/block
 * Accepts multipart file upload with fields: blk, rev, xor
 */
export function handleAnalyzeBlock(req: Request, res: Response): void {
    try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;

        if (!files || !files.blk || !files.rev || !files.xor) {
            res.status(400).json(
                makeError(ErrorCodes.INVALID_ARGS, 'Block analysis requires blk, rev, and xor file uploads')
            );
            return;
        }

        const blkData = files.blk[0].buffer;
        const revData = files.rev[0].buffer;
        const xorData = files.xor[0].buffer;

        const block = parseBlock(blkData, revData, xorData);

        if (!block.validation.merkleValid) {
            res.status(400).json(
                makeError(
                    ErrorCodes.MERKLE_MISMATCH,
                    `Merkle root mismatch: computed ${block.validation.computedMerkleRoot} vs header ${block.validation.headerMerkleRoot}`
                )
            );
            return;
        }

        const output = {
            ok: true,
            block_hash: block.blockHash,
            header: block.header,
            validation: {
                merkle_valid: block.validation.merkleValid,
                computed_merkle_root: block.validation.computedMerkleRoot,
                coinbase_valid: block.validation.coinbaseValid,
                bip34_height: block.validation.bip34Height,
            },
            tx_count: block.transactions.length,
            transactions: block.txids.map((txid, idx) => ({
                index: idx,
                txid,
                is_coinbase: idx === 0,
            })),
            undo_available: !!block.undoData,
        };

        res.json(output);
    } catch (e: any) {
        res.status(500).json(
            makeError(ErrorCodes.SERVER_ERROR, `Block analysis failed: ${e.message}`)
        );
    }
}
