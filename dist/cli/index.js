"use strict";
/**
 * CLI entry point.
 * Dispatches to transaction mode or block mode based on arguments.
 *
 * Usage:
 *   npx ts-node src/cli/index.ts <fixture.json>
 *   npx ts-node src/cli/index.ts --block <blk.dat> <rev.dat> <xor.dat>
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
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const transactionMode_1 = require("./transactionMode");
const blockMode_1 = require("./blockMode");
const error_1 = require("../core/validation/error");
function main() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.INVALID_ARGS, 'Usage: cli.sh <fixture.json> OR cli.sh --block <blk.dat> <rev.dat> <xor.dat>');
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
            const err = (0, error_1.makeError)(error_1.ErrorCodes.INVALID_ARGS, 'Block mode requires 3 files: --block <blk.dat> <rev.dat> <xor.dat>');
            console.log(JSON.stringify(err, null, 2));
            process.exit(1);
        }
        const blkPath = path.resolve(args[1]);
        const revPath = path.resolve(args[2]);
        const xorPath = path.resolve(args[3]);
        (0, blockMode_1.runBlockMode)(blkPath, revPath, xorPath);
        return;
    }
    // Transaction mode
    const fixturePath = path.resolve(args[0]);
    (0, transactionMode_1.runTransactionMode)(fixturePath);
}
main();
//# sourceMappingURL=index.js.map