"use strict";
/**
 * SegWit savings calculation.
 * Computes how much weight is saved by using SegWit vs legacy serialization.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateSegwitSavings = calculateSegwitSavings;
const weight_1 = require("../bitcoin/weight");
/**
 * Calculate SegWit savings for a transaction.
 */
function calculateSegwitSavings(tx) {
    if (!tx.isSegwit)
        return null;
    const weightInfo = (0, weight_1.calculateWeight)(tx);
    // If legacy: all bytes count at weight 4
    const totalBytes = tx.size;
    const weightIfLegacy = totalBytes * 4;
    const savingsPct = weightIfLegacy > 0
        ? Number(((1 - (weightInfo.weight / weightIfLegacy)) * 100).toFixed(2))
        : 0;
    return {
        witness_bytes: weightInfo.witnessBytes,
        non_witness_bytes: weightInfo.nonWitnessBytes,
        weight_actual: weightInfo.weight,
        weight_if_legacy: weightIfLegacy,
        savings_pct: savingsPct,
    };
}
//# sourceMappingURL=segwitSavings.js.map