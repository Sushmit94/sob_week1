/**
 * Dust threshold detection.
 * Standard dust thresholds:
 *   - Non-SegWit: 546 satoshis
 *   - SegWit (P2WPKH): 294 satoshis
 *   - SegWit (P2WSH): 330 satoshis
 *   - Taproot (P2TR): 330 satoshis
 */
import { TxOutput } from '../bitcoin/txParser';
import { OutputScriptType } from '../scripts/scriptClassifier';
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
export declare function getDustThreshold(scriptType: OutputScriptType): number;
/**
 * Check a single output for dust.
 */
export declare function checkDust(output: TxOutput): DustCheck;
/**
 * Check all outputs in a transaction for dust.
 */
export declare function checkAllDust(outputs: TxOutput[]): DustCheck[];
//# sourceMappingURL=dust.d.ts.map