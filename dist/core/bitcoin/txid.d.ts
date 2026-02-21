/**
 * TXID computation: double SHA256 of non-witness serialization, reversed.
 */
import { ParsedTransaction } from './txParser';
/**
 * Compute the TXID for a parsed transaction.
 * TXID = reversed(double-SHA256(non-witness serialization))
 */
export declare function computeTxid(tx: ParsedTransaction): string;
//# sourceMappingURL=txid.d.ts.map