/**
 * BIP141 Weight calculation.
 *
 * Weight = (non_witness_bytes × 4) + witness_bytes
 * vBytes = ceil(Weight / 4)
 */

import { ParsedTransaction } from './txParser';

export interface WeightResult {
    weight: number;
    vbytes: number;
    nonWitnessBytes: number;
    witnessBytes: number;
}

export function calculateWeight(tx: ParsedTransaction): WeightResult {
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
