/**
 * CLI entry point.
 * Dispatches to transaction mode or block mode based on arguments.
 *
 * Usage:
 *   npx ts-node src/cli/index.ts <fixture.json>
 *   npx ts-node src/cli/index.ts --block <blk.dat> <rev.dat> <xor.dat>
 */

import * as path from 'path';
import * as fs from 'fs';
import { runTransactionMode } from './transactionMode';
import { runBlockMode } from './blockMode';
import { makeError, ErrorCodes } from '../core/validation/error';

function main(): void {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        const err = makeError(
            ErrorCodes.INVALID_ARGS,
            'Usage: cli.sh <fixture.json> OR cli.sh --block <blk.dat> <rev.dat> <xor.dat>'
        );
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }

    // Ensure out/ directory exists
    const outDir = path.resolve(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
    }

    // Block mode
    if (args[0] === '--block') {
        if (args.length < 4) {
            const err = makeError(
                ErrorCodes.INVALID_ARGS,
                'Block mode requires 3 files: --block <blk.dat> <rev.dat> <xor.dat>'
            );
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }

        const blkPath = path.resolve(args[1]);
        const revPath = path.resolve(args[2]);
        const xorPath = path.resolve(args[3]);

        runBlockMode(blkPath, revPath, xorPath);
        return;
    }

    // Transaction mode
    const fixturePath = path.resolve(args[0]);
    runTransactionMode(fixturePath);
}

main();
