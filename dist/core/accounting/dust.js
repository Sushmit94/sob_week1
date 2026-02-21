"use strict";
/**
 * Dust threshold detection.
 * Standard dust thresholds:
 *   - Non-SegWit: 546 satoshis
 *   - SegWit (P2WPKH): 294 satoshis
 *   - SegWit (P2WSH): 330 satoshis
 *   - Taproot (P2TR): 330 satoshis
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDustThreshold = getDustThreshold;
exports.checkDust = checkDust;
exports.checkAllDust = checkAllDust;
const scriptClassifier_1 = require("../scripts/scriptClassifier");
/**
 * Get dust threshold for a script type.
 */
function getDustThreshold(scriptType) {
    switch (scriptType) {
        case 'p2wpkh':
            return 294;
        case 'p2wsh':
        case 'p2tr':
            return 330;
        case 'op_return':
            return 0; // OP_RETURN outputs are never dust
        default:
            return 546;
    }
}
/**
 * Check a single output for dust.
 */
function checkDust(output) {
    const scriptType = (0, scriptClassifier_1.classifyOutputScript)(output.scriptPubKeyBytes);
    const threshold = getDustThreshold(scriptType);
    return {
        outputIndex: output.index,
        value: output.value,
        isDust: scriptType !== 'op_return' && output.value < threshold,
        threshold,
        scriptType,
    };
}
/**
 * Check all outputs in a transaction for dust.
 */
function checkAllDust(outputs) {
    return outputs.map(checkDust);
}
//# sourceMappingURL=dust.js.map