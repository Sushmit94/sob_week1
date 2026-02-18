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
export function parseWitnessStacks(tx: ParsedTransaction): WitnessStack[] {
    if (!tx.isSegwit) return [];

    return tx.inputs.map((input, idx) => {
        const stack = input.witness.length > 0 ? input.witness[0] : [];
        const items: WitnessItem[] = stack.map((hex) => ({
            hex,
            size: hex.length / 2,
        }));

        const totalBytes = items.reduce((sum, item) => sum + item.size, 0);

        return {
            inputIndex: idx,
            items,
            totalBytes,
        };
    });
}

/**
 * Get total witness bytes across all inputs.
 */
export function getTotalWitnessBytes(tx: ParsedTransaction): number {
    if (!tx.isSegwit) return 0;
    return tx.witnessSize;
}
