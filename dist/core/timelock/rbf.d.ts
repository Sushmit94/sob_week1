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
/**
 * Detect RBF signaling in a transaction.
 */
export declare function detectRbf(tx: ParsedTransaction): RbfResult;
//# sourceMappingURL=rbf.d.ts.map