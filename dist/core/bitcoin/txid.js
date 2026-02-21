"use strict";
/**
 * TXID computation: double SHA256 of non-witness serialization, reversed.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeTxid = computeTxid;
const hash_1 = require("../../utils/hash");
const hex_1 = require("../../utils/hex");
/**
 * Compute the TXID for a parsed transaction.
 * TXID = reversed(double-SHA256(non-witness serialization))
 */
function computeTxid(tx) {
    const hash = (0, hash_1.doubleSha256)(tx.nonWitnessBytes);
    const reversed = Buffer.from(hash);
    reversed.reverse();
    return (0, hex_1.bufferToHex)(reversed);
}
//# sourceMappingURL=txid.js.map