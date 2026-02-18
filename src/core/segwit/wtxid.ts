/**
 * WTXID computation.
 * For SegWit: double SHA256 of the full witness serialization, reversed.
 * For non-SegWit: same as TXID.
 */

import { doubleSha256 } from '../../utils/hash';
import { bufferToHex } from '../../utils/hex';
import { ParsedTransaction, buildWitnessSerialization } from '../bitcoin/txParser';
import { computeTxid } from '../bitcoin/txid';

/**
 * Compute the WTXID for a transaction.
 * For non-SegWit tx, WTXID = TXID.
 * For SegWit tx, WTXID = reversed(double-SHA256(witness serialization)).
 */
export function computeWtxid(tx: ParsedTransaction): string {
    if (!tx.isSegwit) {
        return computeTxid(tx);
    }

    const witnessSerialization = buildWitnessSerialization(tx);
    const hash = doubleSha256(witnessSerialization);
    const reversed = Buffer.from(hash);
    reversed.reverse();
    return bufferToHex(reversed);
}
