"use strict";
/**
 * WTXID computation.
 * For SegWit: double SHA256 of the full witness serialization, reversed.
 * For non-SegWit: same as TXID.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeWtxid = computeWtxid;
const hash_1 = require("../../utils/hash");
const hex_1 = require("../../utils/hex");
const txParser_1 = require("../bitcoin/txParser");
const txid_1 = require("../bitcoin/txid");
/**
 * Compute the WTXID for a transaction.
 * For non-SegWit tx, WTXID = TXID.
 * For SegWit tx, WTXID = reversed(double-SHA256(witness serialization)).
 */
function computeWtxid(tx) {
    if (!tx.isSegwit) {
        return (0, txid_1.computeTxid)(tx);
    }
    const witnessSerialization = (0, txParser_1.buildWitnessSerialization)(tx);
    const hash = (0, hash_1.doubleSha256)(witnessSerialization);
    const reversed = Buffer.from(hash);
    reversed.reverse();
    return (0, hex_1.bufferToHex)(reversed);
}
//# sourceMappingURL=wtxid.js.map