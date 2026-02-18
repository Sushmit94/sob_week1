/**
 * Hex encoding/decoding utilities.
 * No external libraries — pure Buffer operations.
 */

export function hexToBuffer(hex: string): Buffer {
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

export function bufferToHex(buf: Buffer): string {
    return buf.toString('hex');
}

export function reverseHex(hex: string): string {
    const buf = hexToBuffer(hex);
    const reversed = Buffer.from(buf);
    reversed.reverse();
    return bufferToHex(reversed);
}

export function reverseBuffer(buf: Buffer): Buffer {
    const reversed = Buffer.allocUnsafe(buf.length);
    for (let i = 0; i < buf.length; i++) {
        reversed[i] = buf[buf.length - 1 - i];
    }
    return reversed;
}
