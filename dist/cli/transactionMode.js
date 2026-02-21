"use strict";
/**
 * CLI: Single transaction mode.
 * Reads a JSON fixture file, parses and analyzes the transaction,
 * writes output to out/<txid>.json, and prints to stdout.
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
exports.runTransactionMode = runTransactionMode;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const hex_1 = require("../utils/hex");
const txParser_1 = require("../core/bitcoin/txParser");
const fixtureValidator_1 = require("../core/validation/fixtureValidator");
const error_1 = require("../core/validation/error");
const analyzeTransaction_1 = require("./analyzeTransaction");
/**
 * Run transaction mode.
 * @param fixturePath Path to the JSON fixture file
 */
function runTransactionMode(fixturePath) {
    // Read fixture file
    if (!fs.existsSync(fixturePath)) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.FILE_NOT_FOUND, `File not found: ${fixturePath}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    let fileContent;
    try {
        fileContent = fs.readFileSync(fixturePath, 'utf-8');
    }
    catch (e) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.FILE_READ_ERROR, `Failed to read file: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    // Parse JSON
    let fixtureData;
    try {
        fixtureData = JSON.parse(fileContent);
    }
    catch (e) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `Invalid JSON: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    // Validate fixture
    const validationResult = (0, fixtureValidator_1.validateFixture)(fixtureData);
    if (!validationResult.ok) {
        console.log(JSON.stringify(validationResult, null, 2));
        process.exit(1);
    }
    const fixture = validationResult.data;
    // Parse transaction
    let tx;
    try {
        const rawBuf = (0, hex_1.hexToBuffer)(fixture.raw_tx);
        tx = (0, txParser_1.parseTransaction)(rawBuf);
    }
    catch (e) {
        const err = (0, error_1.makeError)(error_1.ErrorCodes.PARSE_ERROR, `Failed to parse transaction: ${e.message}`);
        console.log(JSON.stringify(err, null, 2));
        process.exit(1);
    }
    // Analyze
    const result = (0, analyzeTransaction_1.analyzeTransaction)(tx, fixture.prevouts);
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
//# sourceMappingURL=transactionMode.js.map