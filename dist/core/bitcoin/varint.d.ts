/**
 * Bitcoin CompactSize varint encoding/decoding.
 * Standalone functions (BufferReader also has inline varint reading).
 */
export declare function readVarInt(buffer: Buffer, offset: number): {
    value: number;
    size: number;
};
export declare function writeVarInt(value: number): Buffer;
export declare function varIntSize(value: number): number;
//# sourceMappingURL=varint.d.ts.map