"use strict";
/**
 * Witness parser — extract witness data from a parsed transaction.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseWitnessStacks = parseWitnessStacks;
exports.getTotalWitnessBytes = getTotalWitnessBytes;
/**
 * Parse the witness stacks from a parsed transaction.
 */
function parseWitnessStacks(tx) {
    if (!tx.isSegwit)
        return [];
    return tx.inputs.map((input, idx) => {
        const stack = input.witness.length > 0 ? input.witness[0] : [];
        const items = stack.map((hex) => ({
            hex,
            size: hex.length / 2,
        }));
        const totalBytes = items.reduce((sum, item) => sum + item.size, 0);
        return {
            inputIndex: idx,
            items,
            totalBytes,
        };
    });
}
/**
 * Get total witness bytes across all inputs.
 */
function getTotalWitnessBytes(tx) {
    if (!tx.isSegwit)
        return 0;
    return tx.witnessSize;
}
//# sourceMappingURL=witnessParser.js.map