/**
 * Cryptographic hash functions using Node.js built-in crypto.
 * No external libraries.
 */

import * as crypto from 'crypto';

export function sha256(data: Buffer): Buffer {
    return crypto.createHash('sha256').update(data).digest();
}

export function doubleSha256(data: Buffer): Buffer {
    return sha256(sha256(data));
}

export function ripemd160(data: Buffer): Buffer {
    return crypto.createHash('ripemd160').update(data).digest();
}

export function hash160(data: Buffer): Buffer {
    return ripemd160(sha256(data));
}
