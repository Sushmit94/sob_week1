"use strict";
/**
 * Bitcoin CompactSize varint encoding/decoding.
 * Standalone functions (BufferReader also has inline varint reading).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.readVarInt = readVarInt;
exports.writeVarInt = writeVarInt;
exports.varIntSize = varIntSize;
function readVarInt(buffer, offset) {
    const first = buffer[offset];
    if (first < 0xfd) {
        return { value: first, size: 1 };
    }
    else if (first === 0xfd) {
        return { value: buffer.readUInt16LE(offset + 1), size: 3 };
    }
    else if (first === 0xfe) {
        return { value: buffer.readUInt32LE(offset + 1), size: 5 };
    }
    else {
        const lo = buffer.readUInt32LE(offset + 1);
        const hi = buffer.readUInt32LE(offset + 5);
        const val = hi * 0x100000000 + lo;
        return { value: val, size: 9 };
    }
}
function writeVarInt(value) {
    if (value < 0xfd) {
        const buf = Buffer.alloc(1);
        buf[0] = value;
        return buf;
    }
    else if (value <= 0xffff) {
        const buf = Buffer.alloc(3);
        buf[0] = 0xfd;
        buf.writeUInt16LE(value, 1);
        return buf;
    }
    else if (value <= 0xffffffff) {
        const buf = Buffer.alloc(5);
        buf[0] = 0xfe;
        buf.writeUInt32LE(value, 1);
        return buf;
    }
    else {
        const buf = Buffer.alloc(9);
        buf[0] = 0xff;
        buf.writeUInt32LE(value & 0xffffffff, 1);
        buf.writeUInt32LE(Math.floor(value / 0x100000000), 5);
        return buf;
    }
}
function varIntSize(value) {
    if (value < 0xfd)
        return 1;
    if (value <= 0xffff)
        return 3;
    if (value <= 0xffffffff)
        return 5;
    return 9;
}
//# sourceMappingURL=varint.js.map