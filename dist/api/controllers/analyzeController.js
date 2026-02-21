"use strict";
/**
 * Analyze controller.
 * Handles JSON fixture parsing, raw hex analysis, and block analysis.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleAnalyze = handleAnalyze;
exports.handleAnalyzeBlock = handleAnalyzeBlock;
const hex_1 = require("../../utils/hex");
const txParser_1 = require("../../core/bitcoin/txParser");
const fixtureValidator_1 = require("../../core/validation/fixtureValidator");
const error_1 = require("../../core/validation/error");
const analyzeTransaction_1 = require("../../cli/analyzeTransaction");
const blockParser_1 = require("../../core/bitcoin/blockParser");
/**
 * Handle POST /api/analyze
 * Accepts JSON body with:
 *   { raw_tx: "...", prevouts: [...] }   — fixture format
 *   { hex: "..." }                        — raw hex only
 */
function handleAnalyze(req, res) {
    try {
        const body = req.body;
        if (!body || typeof body !== 'object') {
            res.status(400).json((0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, 'Request body must be a JSON object'));
            return;
        }
        // Try fixture format first
        if (body.raw_tx) {
            const validation = (0, fixtureValidator_1.validateFixture)(body);
            if (!validation.ok) {
                res.status(400).json(validation);
                return;
            }
            const fixture = validation.data;
            const rawBuf = (0, hex_1.hexToBuffer)(fixture.raw_tx);
            const tx = (0, txParser_1.parseTransaction)(rawBuf);
            const result = (0, analyzeTransaction_1.analyzeTransaction)(tx, fixture.prevouts);
            res.json(result);
            return;
        }
        // Try raw hex format
        if (body.hex) {
            const hexValidation = (0, fixtureValidator_1.validateRawHex)(body.hex);
            if (!hexValidation.ok) {
                res.status(400).json(hexValidation);
                return;
            }
            const rawBuf = (0, hex_1.hexToBuffer)(hexValidation.data);
            const tx = (0, txParser_1.parseTransaction)(rawBuf);
            // Parse prevouts if provided separately
            // Internal prevouts from API bodies might still need mapping if they don't match strict fixture shape
            // For now assuming API callers provide valid prevout shapes if manually calling /analyze
            let prevouts;
            if (body.prevouts && Array.isArray(body.prevouts)) {
                prevouts = body.prevouts;
            }
            const result = (0, analyzeTransaction_1.analyzeTransaction)(tx, prevouts);
            res.json(result);
            return;
        }
        res.status(400).json((0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, 'Request must contain "raw_tx" or "hex" field'));
    }
    catch (e) {
        res.status(500).json((0, error_1.makeError)(error_1.ErrorCodes.PARSE_ERROR, `Analysis failed: ${e.message}`));
    }
}
/**
 * Handle POST /api/analyze/block
 * Accepts multipart file upload with fields: blk, rev, xor
 */
function handleAnalyzeBlock(req, res) {
    try {
        const files = req.files;
        if (!files || !files.blk || !files.rev || !files.xor) {
            res.status(400).json((0, error_1.makeError)(error_1.ErrorCodes.INVALID_ARGS, 'Block analysis requires blk, rev, and xor file uploads'));
            return;
        }
        const blkData = files.blk[0].buffer;
        const revData = files.rev[0].buffer;
        const xorData = files.xor[0].buffer;
        const block = (0, blockParser_1.parseBlock)(blkData, revData, xorData);
        if (!block.validation.merkleValid) {
            res.status(400).json((0, error_1.makeError)(error_1.ErrorCodes.MERKLE_MISMATCH, `Merkle root mismatch: computed ${block.validation.computedMerkleRoot} vs header ${block.validation.headerMerkleRoot}`));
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
    }
    catch (e) {
        res.status(500).json((0, error_1.makeError)(error_1.ErrorCodes.SERVER_ERROR, `Block analysis failed: ${e.message}`));
    }
}
//# sourceMappingURL=analyzeController.js.map