/**
 * CLI: Block mode.
 * Reads blk.dat, rev.dat, and xor.dat files,
 * parses the block, and writes output to out/<blockhash>.json.
 */

import * as fs from 'fs';
import * as path from 'path';
import { parseBlock } from '../core/bitcoin/blockParser';
import { makeError, ErrorCodes } from '../core/validation/error';
import { computeTxid } from '../core/bitcoin/txid';
import { analyzeTransaction } from './analyzeTransaction';

/**
 * Run block mode.
 * @param blkPath Path to the blk.dat file
 * @param revPath Path to the rev.dat file
 * @param xorPath Path to the xor.dat file
 */
export function runBlockMode(blkPath: string, revPath: string, xorPath: string): void {
    // Validate file existence
    for (const [label, fpath] of [['blk.dat', blkPath], ['rev.dat', revPath], ['xor.dat', xorPath]]) {
        if (!fs.existsSync(fpath)) {
            const err = makeError(ErrorCodes.FILE_NOT_FOUND, `${label} not found: ${fpath}`);
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }
    }

    // Read files
    let blkData: Buffer, revData: Buffer, xorData: Buffer;
    try {
        blkData = fs.readFileSync(blkPath);
        revData = fs.readFileSync(revPath);
        xorData = fs.readFileSync(xorPath);
    } catch (e: any) {
        const err = makeError(ErrorCodes.FILE_READ_ERROR, `Failed to read files: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Parse block
    let block;
    try {
        block = parseBlock(blkData, revData, xorData);
    } catch (e: any) {
        const err = makeError(ErrorCodes.MALFORMED_BLOCK, `Failed to parse block: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Check validation
    if (!block.validation.merkleValid) {
        const err = makeError(
            ErrorCodes.MERKLE_MISMATCH,
            `Merkle root mismatch: computed ${block.validation.computedMerkleRoot} vs header ${block.validation.headerMerkleRoot}`
        );
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    if (!block.validation.coinbaseValid) {
        const err = makeError(ErrorCodes.INVALID_COINBASE, 'Invalid coinbase structure');
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Build output
    const output = {
        ok: true,
        block_hash: block.blockHash,
        header: block.header,
        coinbase: block.coinbase,
        summary: block.summary,
        validation: {
            merkle_valid: block.validation.merkleValid,
            computed_merkle_root: block.validation.computedMerkleRoot,
            coinbase_valid: block.validation.coinbaseValid,
            bip34_height: block.validation.bip34Height,
        },
        transactions: block.txids.map((txid, idx) => ({
            index: idx,
            txid,
            is_coinbase: idx === 0,
        })),
        undo_available: block.undoAvailable,
        warnings: block.validation.warnings.map((w) => ({
            code: w.code,
            message: w.message,
            severity: w.severity,
        })),
    };

    // Ensure out/ directory exists
    const outDir = path.resolve(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    // Write output
    const outputPath = path.join(outDir, `${block.blockHash}.json`);
    const outputJson = JSON.stringify(output, null, 2);
    fs.writeFileSync(outputPath, outputJson, 'utf-8');

    // Do NOT print to stdout in block mode (per spec: "Print JSON to stdout only in single-tx mode")
    process.exit(0);
}
