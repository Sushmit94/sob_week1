"use strict";
/**
 * Bech32 and Bech32m encoding/decoding (BIP173, BIP350).
 * Used for P2WPKH, P2WSH (bech32), and P2TR (bech32m) addresses.
 * No external libraries.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Bech32Encoding = void 0;
exports.bech32Encode = bech32Encode;
exports.bech32Decode = bech32Decode;
exports.convertBits = convertBits;
exports.encodeSegwitAddress = encodeSegwitAddress;
exports.decodeSegwitAddress = decodeSegwitAddress;
const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_CONST = 1;
const BECH32M_CONST = 0x2bc830a3;
var Bech32Encoding;
(function (Bech32Encoding) {
    Bech32Encoding["BECH32"] = "bech32";
    Bech32Encoding["BECH32M"] = "bech32m";
})(Bech32Encoding || (exports.Bech32Encoding = Bech32Encoding = {}));
function polymod(values) {
    const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
    let chk = 1;
    for (const v of values) {
        const top = chk >> 25;
        chk = ((chk & 0x1ffffff) << 5) ^ v;
        for (let i = 0; i < 5; i++) {
            if ((top >> i) & 1) {
                chk ^= GEN[i];
            }
        }
    }
    return chk;
}
function hrpExpand(hrp) {
    const result = [];
    for (let i = 0; i < hrp.length; i++) {
        result.push(hrp.charCodeAt(i) >> 5);
    }
    result.push(0);
    for (let i = 0; i < hrp.length; i++) {
        result.push(hrp.charCodeAt(i) & 31);
    }
    return result;
}
function verifyChecksum(hrp, data, encoding) {
    const constant = encoding === Bech32Encoding.BECH32 ? BECH32_CONST : BECH32M_CONST;
    return polymod(hrpExpand(hrp).concat(data)) === constant;
}
function createChecksum(hrp, data, encoding) {
    const constant = encoding === Bech32Encoding.BECH32 ? BECH32_CONST : BECH32M_CONST;
    const values = hrpExpand(hrp).concat(data).concat([0, 0, 0, 0, 0, 0]);
    const mod = polymod(values) ^ constant;
    const result = [];
    for (let p = 0; p < 6; p++) {
        result.push((mod >> (5 * (5 - p))) & 31);
    }
    return result;
}
function bech32Encode(hrp, data, encoding) {
    const combined = data.concat(createChecksum(hrp, data, encoding));
    let result = hrp + '1';
    for (const d of combined) {
        result += CHARSET[d];
    }
    return result;
}
function bech32Decode(str) {
    const lower = str.toLowerCase();
    const upper = str.toUpperCase();
    if (str !== lower && str !== upper)
        return null;
    const s = lower;
    const pos = s.lastIndexOf('1');
    if (pos < 1 || pos + 7 > s.length || s.length > 90)
        return null;
    const hrp = s.substring(0, pos);
    const data = [];
    for (let i = pos + 1; i < s.length; i++) {
        const d = CHARSET.indexOf(s[i]);
        if (d === -1)
            return null;
        data.push(d);
    }
    if (verifyChecksum(hrp, data, Bech32Encoding.BECH32)) {
        return { hrp, data: data.slice(0, data.length - 6), encoding: Bech32Encoding.BECH32 };
    }
    if (verifyChecksum(hrp, data, Bech32Encoding.BECH32M)) {
        return { hrp, data: data.slice(0, data.length - 6), encoding: Bech32Encoding.BECH32M };
    }
    return null;
}
/**
 * Convert between 5-bit and 8-bit groups (BIP173).
 */
function convertBits(data, fromBits, toBits, pad) {
    let acc = 0;
    let bits = 0;
    const result = [];
    const maxv = (1 << toBits) - 1;
    for (const value of data) {
        if (value < 0 || (value >> fromBits) !== 0)
            return null;
        acc = (acc << fromBits) | value;
        bits += fromBits;
        while (bits >= toBits) {
            bits -= toBits;
            result.push((acc >> bits) & maxv);
        }
    }
    if (pad) {
        if (bits > 0) {
            result.push((acc << (toBits - bits)) & maxv);
        }
    }
    else {
        if (bits >= fromBits)
            return null;
        if ((acc << (toBits - bits)) & maxv)
            return null;
    }
    return result;
}
/**
 * Encode a SegWit address.
 * witnessVersion: 0 for P2WPKH/P2WSH (bech32), 1 for P2TR (bech32m)
 */
function encodeSegwitAddress(hrp, witnessVersion, witnessProgram) {
    const programBits = convertBits(Array.from(witnessProgram), 8, 5, true);
    if (!programBits) {
        throw new Error('encodeSegwitAddress: convertBits failed');
    }
    const encoding = witnessVersion === 0 ? Bech32Encoding.BECH32 : Bech32Encoding.BECH32M;
    return bech32Encode(hrp, [witnessVersion].concat(programBits), encoding);
}
/**
 * Decode a SegWit address.
 */
function decodeSegwitAddress(hrp, addr) {
    const decoded = bech32Decode(addr);
    if (!decoded || decoded.hrp !== hrp || decoded.data.length < 1)
        return null;
    const witnessVersion = decoded.data[0];
    if (witnessVersion === 0 && decoded.encoding !== Bech32Encoding.BECH32)
        return null;
    if (witnessVersion !== 0 && decoded.encoding !== Bech32Encoding.BECH32M)
        return null;
    const program = convertBits(decoded.data.slice(1), 5, 8, false);
    if (!program || program.length < 2 || program.length > 40)
        return null;
    if (witnessVersion === 0 && program.length !== 20 && program.length !== 32)
        return null;
    return { version: witnessVersion, program: Buffer.from(program) };
}
//# sourceMappingURL=bech32.js.map