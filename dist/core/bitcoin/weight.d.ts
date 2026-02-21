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
export declare function calculateWeight(tx: ParsedTransaction): WeightResult;
//# sourceMappingURL=weight.d.ts.map