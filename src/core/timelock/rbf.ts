/**
 * BIP125 Replace-By-Fee (RBF) detection.
 * A transaction signals RBF if any input has sequence < 0xFFFFFFFE.
 */

import { ParsedTransaction } from '../bitcoin/txParser';

export interface RbfResult {
    signaling: boolean;
    signalingInputs: number[];
    description: string;
}

const RBF_THRESHOLD = 0xfffffffe;

/**
 * Detect RBF signaling in a transaction.
 */
export function detectRbf(tx: ParsedTransaction): RbfResult {
    const signalingInputs: number[] = [];

    for (let i = 0; i < tx.inputs.length; i++) {
        if (tx.inputs[i].sequence < RBF_THRESHOLD) {
            signalingInputs.push(i);
        }
    }

    const signaling = signalingInputs.length > 0;

    return {
        signaling,
        signalingInputs,
        description: signaling
            ? `RBF signaling via input(s): ${signalingInputs.join(', ')} (sequence < 0xFFFFFFFE)`
            : 'No RBF signaling (all sequences >= 0xFFFFFFFE)',
    };
}
