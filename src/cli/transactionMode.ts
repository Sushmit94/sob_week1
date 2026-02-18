/**
 * CLI: Single transaction mode.
 * Reads a JSON fixture file, parses and analyzes the transaction,
 * writes output to out/<txid>.json, and prints to stdout.
 */

import * as fs from 'fs';
import * as path from 'path';
import { hexToBuffer } from '../utils/hex';
import { parseTransaction } from '../core/bitcoin/txParser';
import { validateFixture } from '../core/validation/fixtureValidator';
import { makeError, ErrorCodes } from '../core/validation/error';
import { analyzeTransaction } from './analyzeTransaction';

/**
 * Run transaction mode.
 * @param fixturePath Path to the JSON fixture file
 */
export function runTransactionMode(fixturePath: string): void {
    // Read fixture file
    if (!fs.existsSync(fixturePath)) {
        const err = makeError(ErrorCodes.FILE_NOT_FOUND, `File not found: ${fixturePath}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    let fileContent: string;
    try {
        fileContent = fs.readFileSync(fixturePath, 'utf-8');
    } catch (e: any) {
        const err = makeError(ErrorCodes.FILE_READ_ERROR, `Failed to read file: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Parse JSON
    let fixtureData: unknown;
    try {
        fixtureData = JSON.parse(fileContent);
    } catch (e: any) {
        const err = makeError(ErrorCodes.INVALID_FIXTURE, `Invalid JSON: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Validate fixture
    const validationResult = validateFixture(fixtureData);
    if (!validationResult.ok) {
        console.log(JSON.stringify(validationResult, null, 2));
        process.exit(1);
    }

    const fixture = validationResult.data;

    // Parse transaction
    let tx;
    try {
        const rawBuf = hexToBuffer(fixture.raw_hex);
        tx = parseTransaction(rawBuf);
    } catch (e: any) {
        const err = makeError(ErrorCodes.PARSE_ERROR, `Failed to parse transaction: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Analyze
    const result = analyzeTransaction(tx, fixture.prevouts);

    // Ensure out/ directory exists
    const outDir = path.resolve(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    // Write output
    const outputPath = path.join(outDir, `${result.txid}.json`);
    const outputJson = JSON.stringify(result, null, 2);
    fs.writeFileSync(outputPath, outputJson, 'utf-8');

    // Print to stdout
    console.log(outputJson);
    process.exit(0);
}
