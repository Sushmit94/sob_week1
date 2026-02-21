/**
 * Stateful binary reader for parsing Bitcoin binary data.
 * Wraps a Buffer with offset tracking and bounds checking.
 */
export declare class BufferReader {
    private buffer;
    private offset;
    constructor(buffer: Buffer);
    get position(): number;
    get length(): number;
    get remaining(): number;
    get finished(): boolean;
    private checkBounds;
    readUInt8(): number;
    readUInt16LE(): number;
    readUInt32LE(): number;
    readInt32LE(): number;
    readUInt64LE(): bigint;
    readBytes(n: number): Buffer;
    /**
     * Read n bytes as a zero-copy subarray view (no allocation).
     */
    readBytesView(n: number): Buffer;
    readSlice(n: number): Buffer;
    /**
     * Read a Bitcoin CompactSize varint.
     */
    readVarInt(): number;
    /**
     * Read a Bitcoin CompactSize varint as bigint for amounts.
     */
    readVarIntBigInt(): bigint;
    /**
     * Peek at the next byte without advancing offset.
     */
    peekUInt8(): number;
    /**
     * Get a sub-buffer view from current offset without advancing.
     */
    peekBytes(n: number): Buffer;
    /**
     * Peek at the next n bytes without copying (zero-copy view).
     */
    peekBytesView(n: number): Buffer;
    /**
     * Skip n bytes.
     */
    skip(n: number): void;
    /**
     * Reset to a specific offset.
     */
    seek(offset: number): void;
    /**
     * Get the underlying buffer.
     */
    getBuffer(): Buffer;
    /**
     * Get a slice of the underlying buffer from start to end (absolute positions).
     */
    sliceFrom(start: number, end: number): Buffer;
    /**
     * Zero-copy slice — returns a subarray view of the underlying buffer.
     */
    sliceView(start: number, end: number): Buffer;
}
//# sourceMappingURL=bufferReader.d.ts.map