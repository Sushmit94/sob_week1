/**
 * SegWit savings calculation.
 * Computes how much weight is saved by using SegWit vs legacy serialization.
 */
import { ParsedTransaction } from '../bitcoin/txParser';
export interface SegwitSavings {
    witness_bytes: number;
    non_witness_bytes: number;
    weight_actual: number;
    weight_if_legacy: number;
    savings_pct: number;
}
/**
 * Calculate SegWit savings for a transaction.
 */
export declare function calculateSegwitSavings(tx: ParsedTransaction): SegwitSavings | null;
//# sourceMappingURL=segwitSavings.d.ts.map