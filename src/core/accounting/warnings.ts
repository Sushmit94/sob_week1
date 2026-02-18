/**
 * Warning generation.
 * Detects: HIGH_FEE, DUST_OUTPUT, UNKNOWN_OUTPUT_SCRIPT, RBF_SIGNALING
 */

import { ParsedTransaction } from '../bitcoin/txParser';
import { FeeResult } from './fee';
import { checkAllDust } from './dust';
import { detectRbf } from '../timelock/rbf';
import { classifyOutputScript } from '../scripts/scriptClassifier';

export interface Warning {
    code: string;
    message: string;
    severity: 'info' | 'warning' | 'critical';
}

/**
 * Generate all applicable warnings for a transaction.
 */
export function generateWarnings(
    tx: ParsedTransaction,
    feeResult: FeeResult | null,
): Warning[] {
    const warnings: Warning[] = [];

    // HIGH_FEE: fee > 1 BTC (100,000,000 sats) or fee rate > 1000 sat/vB
    if (feeResult) {
        if (feeResult.fee > 100_000_000) {
            warnings.push({
                code: 'HIGH_FEE',
                message: `Transaction fee is extremely high: ${feeResult.fee} satoshis (${(feeResult.fee / 1e8).toFixed(8)} BTC)`,
                severity: 'critical',
            });
        } else if (parseFloat(feeResult.feeRate) > 1000) {
            warnings.push({
                code: 'HIGH_FEE',
                message: `Fee rate is high: ${feeResult.feeRate} sat/vB`,
                severity: 'warning',
            });
        }
    }

    // DUST_OUTPUT
    const dustChecks = checkAllDust(tx.outputs);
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
        const scriptType = classifyOutputScript(tx.outputs[i].scriptPubKeyBytes);
        if (scriptType === 'unknown') {
            warnings.push({
                code: 'UNKNOWN_OUTPUT_SCRIPT',
                message: `Output ${i} has an unknown script type`,
                severity: 'info',
            });
        }
    }

    // RBF_SIGNALING
    const rbf = detectRbf(tx);
    if (rbf.signaling) {
        warnings.push({
            code: 'RBF_SIGNALING',
            message: rbf.description,
            severity: 'info',
        });
    }

    return warnings;
}
