/**
 * Analyze controller.
 * Handles JSON fixture parsing, raw hex analysis, and block analysis.
 */

import { Request, Response } from 'express';
import { gunzipSync } from 'zlib';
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

        // Normalize: accept raw_hex as alias for raw_tx
        if (body.raw_hex && !body.raw_tx) {
            body.raw_tx = body.raw_hex;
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

            // Normalize prevouts from various field name conventions
            let prevouts: any[] | undefined;
            if (body.prevouts && Array.isArray(body.prevouts)) {
                prevouts = body.prevouts.map((p: any) => ({
                    txid: p.txid || p.txId || '',
                    vout: p.vout ?? p.index ?? 0,
                    value_sats: p.value_sats ?? p.value ?? p.amount ?? 0,
                    script_pubkey_hex: p.script_pubkey_hex || p.scriptPubKey || p.script_pub_key || p.scriptpubkey || '',
                }));
            }

            const result = analyzeTransaction(tx, prevouts);
            res.json(result);
            return;
        }

        res.status(400).json(
            makeError(ErrorCodes.INVALID_FIXTURE, 'Request must contain "raw_tx" or "hex" field')
        );
    } catch (e: any) {
        const msg = e.message || String(e);
        // Detect buffer overflow / malformed hex errors
        if (msg.includes('BufferReader') || msg.includes('attempted to read')) {
            res.status(400).json(
                makeError(ErrorCodes.PARSE_ERROR,
                    `Transaction hex appears malformed or truncated. Ensure you pasted the complete raw transaction hex. Details: ${msg}`)
            );
        } else {
            res.status(500).json(
                makeError(ErrorCodes.PARSE_ERROR, `Analysis failed: ${msg}`)
            );
        }
    }
}

/**
 * Handle POST /api/analyze/block
 * Accepts multipart file upload with fields: blk, rev, xor
 */
/**
 * Auto-detect gzip magic bytes (0x1f 0x8b) and decompress if needed.
 */
function maybeGunzip(buf: Buffer): Buffer {
    if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
        return gunzipSync(buf);
    }
    return buf;
}

export function handleAnalyzeBlock(req: Request, res: Response): void {
    try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;

        if (!files || !files.blk || !files.rev || !files.xor) {
            res.status(400).json(
                makeError(ErrorCodes.INVALID_ARGS, 'Block analysis requires blk, rev, and xor file uploads')
            );
            return;
        }

        // Auto-decompress gzip files (e.g. blk05051.dat.gz)
        const blkData = maybeGunzip(files.blk[0].buffer);
        const revData = maybeGunzip(files.rev[0].buffer);
        const xorData = maybeGunzip(files.xor[0].buffer);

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
