/**
 * Undo data parser.
 * Parses Bitcoin Core undo files (rev*.dat) which contain the spent outputs
 * needed to fully validate and reconstruct blocks.
 *
 * XOR decoding is applied if an XOR key file is provided.
 * Compressed scripts are expanded per Bitcoin Core's format.
 */
export interface UndoCoin {
    height: number;
    isCoinbase: boolean;
    value: number;
    scriptPubKey: Buffer;
    scriptPubKeyHex: string;
}
export interface UndoData {
    /** Undo coins grouped by transaction (excluding coinbase) */
    txUndoData: UndoCoin[][];
}
/**
 * XOR decode a buffer with a key buffer.
 * The key is applied cyclically.
 */
export declare function xorDecode(data: Buffer, key: Buffer): Buffer;
/**
 * Parse undo data from a buffer (already XOR-decoded if needed).
 * The undo data contains coins spent by each non-coinbase transaction in the block,
 * in reverse transaction order.
 */
export declare function parseUndoData(data: Buffer, txCount: number): UndoData;
//# sourceMappingURL=undoParser.d.ts.map