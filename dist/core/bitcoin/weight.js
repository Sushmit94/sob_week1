"use strict";
/**
 * BIP141 Weight calculation.
 *
 * Weight = (non_witness_bytes × 4) + witness_bytes
 * vBytes = ceil(Weight / 4)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateWeight = calculateWeight;
function calculateWeight(tx) {
    const nonWitnessBytes = tx.strippedSize;
    const witnessBytes = tx.witnessSize;
    const weight = (nonWitnessBytes * 4) + witnessBytes;
    const vbytes = Math.ceil(weight / 4);
    return {
        weight,
        vbytes,
        nonWitnessBytes,
        witnessBytes,
    };
}
//# sourceMappingURL=weight.js.map