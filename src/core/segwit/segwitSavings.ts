/**
 * SegWit savings calculation.
 * Computes how much weight is saved by using SegWit vs legacy serialization.
 */

import { ParsedTransaction } from '../bitcoin/txParser';
import { calculateWeight } from '../bitcoin/weight';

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
export function calculateSegwitSavings(tx: ParsedTransaction): SegwitSavings | null {
    if (!tx.isSegwit) return null;

    const weightInfo = calculateWeight(tx);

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
