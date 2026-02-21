"use strict";
/**
 * Warning generation.
 * Detects: HIGH_FEE, DUST_OUTPUT, UNKNOWN_OUTPUT_SCRIPT, RBF_SIGNALING
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateWarnings = generateWarnings;
const dust_1 = require("./dust");
const rbf_1 = require("../timelock/rbf");
const scriptClassifier_1 = require("../scripts/scriptClassifier");
/**
 * Generate all applicable warnings for a transaction.
 */
function generateWarnings(tx, feeResult) {
    const warnings = [];
    // HIGH_FEE: fee > 1,000,000 sats OR fee rate > 200 sat/vB
    if (feeResult) {
        if (feeResult.fee > 1000000 || parseFloat(feeResult.feeRate) > 200) {
            warnings.push({
                code: 'HIGH_FEE',
                message: `Transaction fee is high: ${feeResult.fee} satoshis, rate: ${feeResult.feeRate} sat/vB`,
                severity: 'critical',
            });
        }
    }
    // DUST_OUTPUT
    const dustChecks = (0, dust_1.checkAllDust)(tx.outputs);
    for (const check of dustChecks) {
        if (check.isDust) {
            warnings.push({
                code: 'DUST_OUTPUT',
                message: `Output ${check.outputIndex} is dust: ${check.value} sats < ${check.threshold} sats threshold (${check.scriptType})`,
                severity: 'warning',
            });
        }
    }
    // UNKNOWN_OUTPUT_SCRIPT
    for (let i = 0; i < tx.outputs.length; i++) {
        const scriptType = (0, scriptClassifier_1.classifyOutputScript)(tx.outputs[i].scriptPubKeyBytes);
        if (scriptType === 'unknown') {
            warnings.push({
                code: 'UNKNOWN_OUTPUT_SCRIPT',
                message: `Output ${i} has an unknown script type`,
                severity: 'info',
            });
        }
    }
    // RBF_SIGNALING
    const rbf = (0, rbf_1.detectRbf)(tx);
    if (rbf.signaling) {
        warnings.push({
            code: 'RBF_SIGNALING',
            message: rbf.description,
            severity: 'info',
        });
    }
    return warnings;
}
//# sourceMappingURL=warnings.js.map