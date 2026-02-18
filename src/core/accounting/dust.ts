/**
 * Dust threshold detection.
 * Standard dust thresholds:
 *   - Non-SegWit: 546 satoshis
 *   - SegWit (P2WPKH): 294 satoshis
 *   - SegWit (P2WSH): 330 satoshis
 *   - Taproot (P2TR): 330 satoshis
 */

import { TxOutput } from '../bitcoin/txParser';
import { classifyOutputScript, OutputScriptType } from '../scripts/scriptClassifier';

export interface DustCheck {
    outputIndex: number;
    value: number;
    isDust: boolean;
    threshold: number;
    scriptType: OutputScriptType;
}

/**
 * Get dust threshold for a script type.
 */
export function getDustThreshold(scriptType: OutputScriptType): number {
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
export function checkDust(output: TxOutput): DustCheck {
    const scriptType = classifyOutputScript(output.scriptPubKeyBytes);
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
export function checkAllDust(outputs: TxOutput[]): DustCheck[] {
    return outputs.map(checkDust);
}
