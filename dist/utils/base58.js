"use strict";
/**
 * Base58 and Base58Check encoding/decoding.
 * Used for P2PKH and P2SH addresses.
 * No external libraries.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.base58Encode = base58Encode;
exports.base58Decode = base58Decode;
exports.base58CheckEncode = base58CheckEncode;
exports.base58CheckDecode = base58CheckDecode;
const hash_1 = require("./hash");
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ALPHABET_MAP = {};
for (let i = 0; i < ALPHABET.length; i++) {
    ALPHABET_MAP[ALPHABET[i]] = i;
}
function base58Encode(buffer) {
    if (buffer.length === 0)
        return '';
    // Count leading zeros
    let zeros = 0;
    for (let i = 0; i < buffer.length && buffer[i] === 0; i++) {
        zeros++;
    }
    // Convert to base58
    const digits = [0];
    for (let i = zeros; i < buffer.length; i++) {
        let carry = buffer[i];
        for (let j = 0; j < digits.length; j++) {
            carry += digits[j] << 8;
            digits[j] = carry % 58;
            carry = (carry / 58) | 0;
        }
        while (carry > 0) {
            digits.push(carry % 58);
            carry = (carry / 58) | 0;
        }
    }
    // Build string
    let result = '';
    for (let i = 0; i < zeros; i++) {
        result += ALPHABET[0];
    }
    for (let i = digits.length - 1; i >= 0; i--) {
        result += ALPHABET[digits[i]];
    }
    return result;
}
function base58Decode(str) {
    if (str.length === 0)
        return Buffer.alloc(0);
    // Count leading '1's
    let zeros = 0;
    for (let i = 0; i < str.length && str[i] === '1'; i++) {
        zeros++;
    }
    // Convert from base58
    const bytes = [0];
    for (let i = zeros; i < str.length; i++) {
        const value = ALPHABET_MAP[str[i]];
        if (value === undefined) {
            throw new Error(`base58Decode: invalid character '${str[i]}'`);
        }
        let carry = value;
        for (let j = 0; j < bytes.length; j++) {
            carry += bytes[j] * 58;
            bytes[j] = carry & 0xff;
            carry >>= 8;
        }
        while (carry > 0) {
            bytes.push(carry & 0xff);
            carry >>= 8;
        }
    }
    // Build buffer with leading zeros
    const result = Buffer.alloc(zeros + bytes.length);
    for (let i = bytes.length - 1; i >= 0; i--) {
        result[zeros + (bytes.length - 1 - i)] = bytes[i];
    }
    return result;
}
function base58CheckEncode(version, payload) {
    const versionedPayload = Buffer.alloc(1 + payload.length);
    versionedPayload[0] = version;
    payload.copy(versionedPayload, 1);
    const checksum = (0, hash_1.sha256)((0, hash_1.sha256)(versionedPayload)).subarray(0, 4);
    const full = Buffer.concat([versionedPayload, checksum]);
    return base58Encode(full);
}
function base58CheckDecode(address) {
    const full = base58Decode(address);
    if (full.length < 5) {
        throw new Error('base58CheckDecode: too short');
    }
    const payload = full.subarray(0, full.length - 4);
    const checksum = full.subarray(full.length - 4);
    const expectedChecksum = (0, hash_1.sha256)((0, hash_1.sha256)(payload)).subarray(0, 4);
    if (!checksum.equals(expectedChecksum)) {
        throw new Error('base58CheckDecode: invalid checksum');
    }
    return {
        version: payload[0],
        payload: payload.subarray(1),
    };
}
//# sourceMappingURL=base58.js.map