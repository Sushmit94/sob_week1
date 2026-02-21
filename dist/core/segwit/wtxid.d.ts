/**
 * WTXID computation.
 * For SegWit: double SHA256 of the full witness serialization, reversed.
 * For non-SegWit: same as TXID.
 */
import { ParsedTransaction } from '../bitcoin/txParser';
/**
 * Compute the WTXID for a transaction.
 * For non-SegWit tx, WTXID = TXID.
 * For SegWit tx, WTXID = reversed(double-SHA256(witness serialization)).
 */
export declare function computeWtxid(tx: ParsedTransaction): string;
//# sourceMappingURL=wtxid.d.ts.map