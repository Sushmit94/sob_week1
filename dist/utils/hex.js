"use strict";
/**
 * Hex encoding/decoding utilities.
 * No external libraries — pure Buffer operations.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.hexToBuffer = hexToBuffer;
exports.bufferToHex = bufferToHex;
exports.reverseHex = reverseHex;
exports.reverseBuffer = reverseBuffer;
function hexToBuffer(hex) {
    if (typeof hex !== 'string') {
        throw new Error('hexToBuffer: input must be a string');
    }
    const cleaned = hex.replace(/\s+/g, '');
    if (cleaned.length % 2 !== 0) {
        throw new Error('hexToBuffer: odd-length hex string');
    }
    if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
        throw new Error('hexToBuffer: invalid hex characters');
    }
    return Buffer.from(cleaned, 'hex');
}
function bufferToHex(buf) {
    return buf.toString('hex');
}
function reverseHex(hex) {
    const buf = hexToBuffer(hex);
    const reversed = Buffer.from(buf);
    reversed.reverse();
    return bufferToHex(reversed);
}
function reverseBuffer(buf) {
    const reversed = Buffer.allocUnsafe(buf.length);
    for (let i = 0; i < buf.length; i++) {
        reversed[i] = buf[buf.length - 1 - i];
    }
    return reversed;
}
//# sourceMappingURL=hex.js.map