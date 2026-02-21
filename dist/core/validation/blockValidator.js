"use strict";
/**
 * Block-level validation.
 * Validates merkle root, coinbase structure, BIP34 height.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBlock = validateBlock;
const hash_1 = require("../../utils/hash");
const hex_1 = require("../../utils/hex");
const merkle_1 = require("../bitcoin/merkle");
/**
 * Validate a parsed block.
 */
function validateBlock(headerMerkleRoot, transactions) {
    const warnings = [];
    // Compute merkle root from transaction hashes
    const txHashes = transactions.map((tx) => {
        return (0, hash_1.doubleSha256)(tx.nonWitnessBytes);
    });
    const computedRoot = (0, merkle_1.computeMerkleRoot)(txHashes);
    const merkleValid = computedRoot.equals(headerMerkleRoot);
    if (!merkleValid) {
        warnings.push({
            code: 'MERKLE_MISMATCH',
            message: `Computed merkle root ${(0, hex_1.bufferToHex)(computedRoot)} does not match header ${(0, hex_1.bufferToHex)(headerMerkleRoot)}`,
            severity: 'critical',
        });
    }
    // Validate coinbase
    let coinbaseValid = false;
    let bip34Height = null;
    if (transactions.length > 0) {
        const coinbase = transactions[0];
        // Coinbase input: txid = 0000...0000, vout = 0xFFFFFFFF
        if (coinbase.inputs.length > 0) {
            const firstInput = coinbase.inputs[0];
            const isNullTxid = firstInput.txid === '0'.repeat(64);
            const isMaxVout = firstInput.vout === 0xffffffff;
            coinbaseValid = isNullTxid && isMaxVout;
            // BIP34: decode height from coinbase scriptSig
            if (coinbaseValid && firstInput.scriptSigBytes.length > 0) {
                bip34Height = decodeBip34Height(firstInput.scriptSigBytes);
            }
        }
    }
    if (!coinbaseValid) {
        warnings.push({
            code: 'INVALID_COINBASE',
            message: 'First transaction does not appear to be a valid coinbase',
            severity: 'critical',
        });
    }
    return {
        merkleValid,
        computedMerkleRoot: (0, hex_1.bufferToHex)(computedRoot),
        headerMerkleRoot: (0, hex_1.bufferToHex)(headerMerkleRoot),
        coinbaseValid,
        bip34Height,
        warnings,
    };
}
/**
 * Decode BIP34 height from coinbase scriptSig.
 * The first byte is the push length, followed by the height in little-endian.
 */
function decodeBip34Height(scriptSig) {
    if (scriptSig.length < 1)
        return null;
    const pushLen = scriptSig[0];
    // If pushLen is 1-4, it's a push of that many bytes (the height)
    if (pushLen >= 1 && pushLen <= 4 && scriptSig.length >= pushLen + 1) {
        let height = 0;
        for (let i = 0; i < pushLen; i++) {
            height |= scriptSig[i + 1] << (8 * i);
        }
        return height;
    }
    return null;
}
//# sourceMappingURL=blockValidator.js.map