/**
 * Merkle root computation.
 * Recursive double-SHA256 pair-hashing as per Bitcoin protocol.
 */
/**
 * Compute the Merkle root of a list of transaction hashes.
 * Hashes should be in internal byte order (i.e., the raw 32-byte hashes, NOT display-order).
 *
 * @param hashes Array of 32-byte Buffers (raw tx hashes in internal byte order)
 * @returns 32-byte Merkle root Buffer in internal byte order
 */
export declare function computeMerkleRoot(hashes: Buffer[]): Buffer;
/**
 * Convert a display-order txid hex string to internal byte order buffer.
 */
export declare function txidToInternalOrder(txidHex: string): Buffer;
//# sourceMappingURL=merkle.d.ts.map