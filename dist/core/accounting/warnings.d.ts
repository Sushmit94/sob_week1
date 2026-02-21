/**
 * Warning generation.
 * Detects: HIGH_FEE, DUST_OUTPUT, UNKNOWN_OUTPUT_SCRIPT, RBF_SIGNALING
 */
import { ParsedTransaction } from '../bitcoin/txParser';
import { FeeResult } from './fee';
export interface Warning {
    code: string;
    message: string;
    severity: 'info' | 'warning' | 'critical';
}
/**
 * Generate all applicable warnings for a transaction.
 */
export declare function generateWarnings(tx: ParsedTransaction, feeResult: FeeResult | null): Warning[];
//# sourceMappingURL=warnings.d.ts.map