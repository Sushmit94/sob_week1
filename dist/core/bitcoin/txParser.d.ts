/**
 * Full Bitcoin transaction parser — SegWit-aware.
 * Parses from raw hex, tracks byte positions for weight calculation.
 * No external Bitcoin libraries.
 *
 * PERFORMANCE: Supports a lightweight mode for batch block processing
 * that skips unused hex conversions and buffer copies.
 */
export interface TxInput {
    txid: string;
    vout: number;
    scriptSig: string;
    scriptSigBytes: Buffer;
    sequence: number;
    witness: string[][];
    witnessBuffers: Buffer[][];
}
export interface TxOutput {
    value: number;
    valueBigInt: bigint;
    scriptPubKey: string;
    scriptPubKeyBytes: Buffer;
    index: number;
}
export interface ParsedTransaction {
    version: number;
    inputs: TxInput[];
    outputs: TxOutput[];
    locktime: number;
    isSegwit: boolean;
    rawHex: string;
    /** The full raw buffer */
    rawBuffer: Buffer;
    /** Non-witness serialization bytes (for TXID) */
    nonWitnessBytes: Buffer;
    /** Total size in bytes (with witness if present) */
    size: number;
    /** Size without witness data */
    strippedSize: number;
    /** Witness data size in bytes */
    witnessSize: number;
}
/**
 * Parse a raw transaction from a Buffer.
 * @param raw The raw transaction bytes
 * @param lightweight If true, skip rawHex/rawBuffer and defer some hex conversions for speed
 */
export declare function parseTransaction(raw: Buffer, lightweight?: boolean): ParsedTransaction;
/**
 * Build the full SegWit serialization (for WTXID computation).
 */
export declare function buildWitnessSerialization(tx: ParsedTransaction): Buffer;
//# sourceMappingURL=txParser.d.ts.map