/**
 * TXID computation: double SHA256 of non-witness serialization, reversed.
 */

import { doubleSha256 } from '../../utils/hash';
import { bufferToHex } from '../../utils/hex';
import { ParsedTransaction } from './txParser';

/**
 * Compute the TXID for a parsed transaction.
 * TXID = reversed(double-SHA256(non-witness serialization))
 */
export function computeTxid(tx: ParsedTransaction): string {
    const hash = doubleSha256(tx.nonWitnessBytes);
    const reversed = Buffer.from(hash);
    reversed.reverse();
    return bufferToHex(reversed);
}
