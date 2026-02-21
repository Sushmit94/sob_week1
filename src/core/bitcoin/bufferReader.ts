/**
 * Stateful binary reader for parsing Bitcoin binary data.
 * Wraps a Buffer with offset tracking and bounds checking.
 */

export class BufferReader {
    private buffer: Buffer;
    private offset: number;

    constructor(buffer: Buffer) {
        this.buffer = buffer;
        this.offset = 0;
    }

    get position(): number {
        return this.offset;
    }

    get length(): number {
        return this.buffer.length;
    }

    get remaining(): number {
        return this.buffer.length - this.offset;
    }

    get finished(): boolean {
        return this.offset >= this.buffer.length;
    }

    private checkBounds(n: number): void {
        if (this.offset + n > this.buffer.length) {
            throw new Error(
                `BufferReader: attempted to read ${n} bytes at offset ${this.offset}, ` +
                `but only ${this.remaining} bytes remain (total: ${this.buffer.length})`
            );
        }
    }

    readUInt8(): number {
        this.checkBounds(1);
        const val = this.buffer[this.offset];
        this.offset += 1;
        return val;
    }

    readUInt16LE(): number {
        this.checkBounds(2);
        const val = this.buffer.readUInt16LE(this.offset);
        this.offset += 2;
        return val;
    }

    readUInt32LE(): number {
        this.checkBounds(4);
        const val = this.buffer.readUInt32LE(this.offset);
        this.offset += 4;
        return val;
    }

    readInt32LE(): number {
        this.checkBounds(4);
        const val = this.buffer.readInt32LE(this.offset);
        this.offset += 4;
        return val;
    }

    readUInt64LE(): bigint {
        this.checkBounds(8);
        const lo = this.buffer.readUInt32LE(this.offset);
        const hi = this.buffer.readUInt32LE(this.offset + 4);
        this.offset += 8;
        return (BigInt(hi) << 32n) | BigInt(lo);
    }

    readBytes(n: number): Buffer {
        this.checkBounds(n);
        const slice = this.buffer.subarray(this.offset, this.offset + n);
        this.offset += n;
        return Buffer.from(slice);
    }

    /**
     * Read n bytes as a zero-copy subarray view (no allocation).
     */
    readBytesView(n: number): Buffer {
        this.checkBounds(n);
        const slice = this.buffer.subarray(this.offset, this.offset + n);
        this.offset += n;
        return slice;
    }

    readSlice(n: number): Buffer {
        return this.readBytes(n);
    }

    /**
     * Read a Bitcoin CompactSize varint.
     */
    readVarInt(): number {
        const first = this.readUInt8();
        if (first < 0xfd) {
            return first;
        } else if (first === 0xfd) {
            return this.readUInt16LE();
        } else if (first === 0xfe) {
            return this.readUInt32LE();
        } else {
            // 0xff → 8 bytes, but we cap at Number.MAX_SAFE_INTEGER
            const val = this.readUInt64LE();
            if (val > BigInt(Number.MAX_SAFE_INTEGER)) {
                throw new Error('BufferReader: varint value exceeds safe integer range');
            }
            return Number(val);
        }
    }

    /**
     * Read a Bitcoin CompactSize varint as bigint for amounts.
     */
    readVarIntBigInt(): bigint {
        const first = this.readUInt8();
        if (first < 0xfd) {
            return BigInt(first);
        } else if (first === 0xfd) {
            return BigInt(this.readUInt16LE());
        } else if (first === 0xfe) {
            return BigInt(this.readUInt32LE());
        } else {
            return this.readUInt64LE();
        }
    }

    /**
     * Peek at the next byte without advancing offset.
     */
    peekUInt8(): number {
        this.checkBounds(1);
        return this.buffer[this.offset];
    }

    /**
     * Get a sub-buffer view from current offset without advancing.
     */
    peekBytes(n: number): Buffer {
        this.checkBounds(n);
        return Buffer.from(this.buffer.subarray(this.offset, this.offset + n));
    }

    /**
     * Peek at the next n bytes without copying (zero-copy view).
     */
    peekBytesView(n: number): Buffer {
        this.checkBounds(n);
        return this.buffer.subarray(this.offset, this.offset + n);
    }

    /**
     * Skip n bytes.
     */
    skip(n: number): void {
        this.checkBounds(n);
        this.offset += n;
    }

    /**
     * Reset to a specific offset.
     */
    seek(offset: number): void {
        if (offset < 0 || offset > this.buffer.length) {
            throw new Error(`BufferReader: seek to invalid offset ${offset}`);
        }
        this.offset = offset;
    }

    /**
     * Get the underlying buffer.
     */
    getBuffer(): Buffer {
        return this.buffer;
    }

    /**
     * Get a slice of the underlying buffer from start to end (absolute positions).
     */
    sliceFrom(start: number, end: number): Buffer {
        return Buffer.from(this.buffer.subarray(start, end));
    }

    /**
     * Zero-copy slice — returns a subarray view of the underlying buffer.
     */
    sliceView(start: number, end: number): Buffer {
        return this.buffer.subarray(start, end);
    }
}
