"use strict";
/**
 * CLI: Block mode.
 * Reads blk.dat, rev.dat, and xor.dat files,
 * parses the block(s), and writes output to out/<blockhash>.json.
 *
 * PERFORMANCE: Builds minimal transaction summaries using data already
 * computed by parseSingleBlock. Does NOT call analyzeTransaction().
 * Uses bytes-level data where possible, converting to hex only where needed.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.runBlockMode = runBlockMode;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const blockParser_1 = require("../core/bitcoin/blockParser");
const error_1 = require("../core/validation/error");
const weight_1 = require("../core/bitcoin/weight");
const scriptClassifier_1 = require("../core/scripts/scriptClassifier");
/**
 * Run block mode.
 * @param blkPath Path to the blk.dat file
 * @param revPath Path to the rev.dat file
 * @param xorPath Path to the xor.dat file
 */
function runBlockMode(blkPath, revPath, xorPath) {
    // Validate file existence
    for (const [label, fpath] of [['blk.dat', blkPath], ['rev.dat', revPath], ['xor.dat', xorPath]]) {
        if (!fs.existsSync(fpath)) {
            const err = (0, error_1.makeError)(error_1.ErrorCodes.FILE_NOT_FOUND, `${label} not found: ${fpath}`);
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }
    }
    // Read files
    let blkData, revData, xorData;
    try {
        const t0 = Date.now();
        blkData = fs.readFileSync(blkPath);
        revData = fs.readFileSync(revPath);
        xorData = fs.readFileSync(xorPath);
        console.error(`[TIMING] File read: ${Date.now() - t0}ms (blk=${blkData.length}, rev=${revData.length}, xor=${xorData.length})`);
    }
    catch (e) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.FILE_READ_ERROR, `Failed to read files: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    // Parse first block only
    let blocks;
    try {
        const t1 = Date.now();
        blocks = (0, blockParser_1.parseAllBlocks)(blkData, revData, xorData);
        console.error(`[TIMING] Block parse: ${Date.now() - t1}ms (txCount=${blocks[0]?.transactions?.length || 0})`);
    }
    catch (e) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.MALFORMED_BLOCK, `Failed to parse block: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    // Ensure out/ directory exists
    const outDir = path.resolve(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }
    for (const block of blocks) {
        // Check merkle root validation
        if (!block.validation.merkleValid) {
            const err = (0, error_1.makeError)(error_1.ErrorCodes.MERKLE_MISMATCH, `Merkle root mismatch: computed ${block.validation.computedMerkleRoot} vs header ${block.validation.headerMerkleRoot}`);
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }
        if (!block.validation.coinbaseValid) {
            const err = (0, error_1.makeError)(error_1.ErrorCodes.INVALID_COINBASE, 'Invalid coinbase structure');
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }
        // Build lightweight transaction summaries
        const transactions = [];
        let totalFeesSats = 0;
        let totalWeight = 0;
        const scriptTypeSummary = {};
        for (let t = 0; t < block.transactions.length; t++) {
            const tx = block.transactions[t];
            const isCoinbase = t === 0;
            const txid = block.txids[t]; // already computed
            const wInfo = (0, weight_1.calculateWeight)(tx);
            totalWeight += wInfo.weight;
            // Classify outputs — only scriptPubKeyBytes needed, no hex
            const vout = [];
            for (let oidx = 0; oidx < tx.outputs.length; oidx++) {
                const out = tx.outputs[oidx];
                const st = (0, scriptClassifier_1.classifyOutputScript)(out.scriptPubKeyBytes);
                scriptTypeSummary[st] = (scriptTypeSummary[st] || 0) + 1;
                vout.push({
                    n: oidx,
                    value_sats: out.value,
                    script_pubkey_hex: out.scriptPubKeyBytes.toString('hex'),
                    script_type: st,
                });
            }
            // Build vin — use bytes for hex conversion
            const vin = tx.inputs.map((input, idx) => {
                const result = {
                    txid: input.txid,
                    vout: input.vout,
                    sequence: input.sequence,
                    script_sig_hex: input.scriptSigBytes.toString('hex'),
                };
                // Add prevout info if available
                if (!isCoinbase && block.undoData && block.undoData.txUndoData[t - 1]) {
                    const undoCoins = block.undoData.txUndoData[t - 1];
                    if (undoCoins[idx]) {
                        result.prevout = {
                            value_sats: undoCoins[idx].value,
                            script_pubkey_hex: undoCoins[idx].scriptPubKeyHex,
                        };
                    }
                }
                // Add witness from buffers
                if (input.witnessBuffers.length > 0 && input.witnessBuffers[0].length > 0) {
                    result.witness = input.witnessBuffers[0].map(b => b.toString('hex'));
                }
                return result;
            });
            // Fee calculation
            let feeSats = null;
            if (!isCoinbase && block.undoData && block.undoData.txUndoData[t - 1]) {
                const undoCoins = block.undoData.txUndoData[t - 1];
                let totalIn = 0;
                for (const coin of undoCoins) {
                    totalIn += coin.value;
                }
                let totalOut = 0;
                for (const out of tx.outputs) {
                    totalOut += out.value;
                }
                feeSats = totalIn - totalOut;
                if (feeSats >= 0) {
                    totalFeesSats += feeSats;
                }
            }
            transactions.push({
                txid,
                segwit: tx.isSegwit,
                version: tx.version,
                locktime: tx.locktime,
                size_bytes: tx.size,
                weight: wInfo.weight,
                vbytes: wInfo.vbytes,
                fee_sats: feeSats,
                fee_rate_sat_vb: feeSats !== null && wInfo.vbytes > 0
                    ? Number((feeSats / wInfo.vbytes).toFixed(2))
                    : null,
                vin,
                vout,
            });
        }
        const totalVbytes = Math.ceil(totalWeight / 4);
        const avgFeeRate = totalVbytes > 0 && block.transactions.length > 1
            ? Number((totalFeesSats / totalVbytes).toFixed(1))
            : 0;
        // Coinbase info — use bytes for hex conversion
        const coinbaseTx = block.transactions[0];
        const coinbaseInput = coinbaseTx.inputs[0];
        const coinbaseTotalOutput = coinbaseTx.outputs.reduce((sum, o) => sum + o.value, 0);
        const output = {
            ok: true,
            mode: "block",
            block_header: {
                version: block.header.version,
                prev_block_hash: block.header.prevBlockHash,
                merkle_root: block.header.merkleRoot,
                merkle_root_valid: block.validation.merkleValid,
                timestamp: block.header.timestamp,
                bits: block.header.bits.toString(16).padStart(8, '0'),
                nonce: block.header.nonce,
                block_hash: block.blockHash,
            },
            tx_count: block.transactions.length,
            coinbase: {
                bip34_height: block.validation.bip34Height,
                coinbase_script_hex: coinbaseInput.scriptSigBytes.toString('hex'),
                total_output_sats: coinbaseTotalOutput,
            },
            transactions: transactions,
            block_stats: {
                total_fees_sats: totalFeesSats,
                total_weight: totalWeight,
                avg_fee_rate_sat_vb: avgFeeRate,
                script_type_summary: scriptTypeSummary,
            },
        };
        // Write output to file
        const t2 = Date.now();
        const outputPath = path.join(outDir, `${block.blockHash}.json`);
        const outputJson = JSON.stringify(output, null, 2);
        fs.writeFileSync(outputPath, outputJson, 'utf-8');
        console.error(`[TIMING] JSON output: ${Date.now() - t2}ms (size=${outputJson.length})`);
    }
    console.error(`[TIMING] Total block mode complete`);
    // Block mode: Do NOT print to stdout
    process.exit(0);
}
//# sourceMappingURL=blockMode.js.map