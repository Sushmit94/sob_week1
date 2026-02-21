/**
 * Witness parser — extract witness data from a parsed transaction.
 */
import { ParsedTransaction } from '../bitcoin/txParser';
export interface WitnessStack {
    inputIndex: number;
    items: WitnessItem[];
    totalBytes: number;
}
export interface WitnessItem {
    hex: string;
    size: number;
}
/**
 * Parse the witness stacks from a parsed transaction.
 */
export declare function parseWitnessStacks(tx: ParsedTransaction): WitnessStack[];
/**
 * Get total witness bytes across all inputs.
 */
export declare function getTotalWitnessBytes(tx: ParsedTransaction): number;
//# sourceMappingURL=witnessParser.d.ts.map