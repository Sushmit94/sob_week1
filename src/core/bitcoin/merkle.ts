/**
 * Merkle root computation.
 * Recursive double-SHA256 pair-hashing as per Bitcoin protocol.
 */

import { doubleSha256 } from '../../utils/hash';

/**
 * Compute the Merkle root of a list of transaction hashes.
 * Hashes should be in internal byte order (i.e., the raw 32-byte hashes, NOT display-order).
 *
 * @param hashes Array of 32-byte Buffers (raw tx hashes in internal byte order)
 * @returns 32-byte Merkle root Buffer in internal byte order
 */
export function computeMerkleRoot(hashes: Buffer[]): Buffer {
    if (hashes.length === 0) {
        throw new Error('computeMerkleRoot: no hashes provided');
    }

    if (hashes.length === 1) {
        return hashes[0];
    }

    let level: Buffer[] = hashes.map(h => Buffer.from(h) as Buffer);

    while (level.length > 1) {
        const nextLevel: Buffer[] = [];

        // If odd number, duplicate last hash
        if (level.length % 2 !== 0) {
            level.push(Buffer.from(level[level.length - 1]));
        }

        for (let i = 0; i < level.length; i += 2) {
            const concatenated = Buffer.concat([level[i], level[i + 1]]);
            nextLevel.push(Buffer.from(doubleSha256(concatenated)));
        }

        level = nextLevel;
    }

    return level[0];
}

/**
 * Convert a display-order txid hex string to internal byte order buffer.
 */
export function txidToInternalOrder(txidHex: string): Buffer {
    const buf = Buffer.from(txidHex, 'hex');
    buf.reverse();
    return buf;
}
