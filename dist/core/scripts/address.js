"use strict";
/**
 * Address derivation from scriptPubKey.
 * Base58Check for P2PKH/P2SH, Bech32 for P2WPKH/P2WSH, Bech32m for P2TR.
 * No external libraries.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.deriveAddress = deriveAddress;
const base58_1 = require("../../utils/base58");
const bech32_1 = require("../../utils/bech32");
const scriptClassifier_1 = require("./scriptClassifier");
const hash_1 = require("../../utils/hash");
/**
 * Derive address from a scriptPubKey buffer.
 * Returns null for OP_RETURN and other non-addressable scripts.
 * Defaults to mainnet.
 */
function deriveAddress(scriptPubKey, network = 'mainnet') {
    const type = (0, scriptClassifier_1.classifyOutputScript)(scriptPubKey);
    const hrp = network === 'mainnet' ? 'bc' : 'tb';
    switch (type) {
        case 'p2pkh': {
            // scriptPubKey: OP_DUP OP_HASH160 <20> OP_EQUALVERIFY OP_CHECKSIG
            const pubkeyHash = scriptPubKey.subarray(3, 23);
            const version = network === 'mainnet' ? 0x00 : 0x6f;
            return { address: (0, base58_1.base58CheckEncode)(version, pubkeyHash), type };
        }
        case 'p2sh': {
            // scriptPubKey: OP_HASH160 <20> OP_EQUAL
            const scriptHash = scriptPubKey.subarray(2, 22);
            const version = network === 'mainnet' ? 0x05 : 0xc4;
            return { address: (0, base58_1.base58CheckEncode)(version, scriptHash), type };
        }
        case 'p2wpkh': {
            // scriptPubKey: OP_0 <20>
            const witnessProgram = scriptPubKey.subarray(2, 22);
            return { address: (0, bech32_1.encodeSegwitAddress)(hrp, 0, witnessProgram), type };
        }
        case 'p2wsh': {
            // scriptPubKey: OP_0 <32>
            const witnessProgram = scriptPubKey.subarray(2, 34);
            return { address: (0, bech32_1.encodeSegwitAddress)(hrp, 0, witnessProgram), type };
        }
        case 'p2tr': {
            // scriptPubKey: OP_1 <32>
            const witnessProgram = scriptPubKey.subarray(2, 34);
            return { address: (0, bech32_1.encodeSegwitAddress)(hrp, 1, witnessProgram), type };
        }
        case 'p2pk': {
            // scriptPubKey: <pubkey> OP_CHECKSIG
            // Derive P2PKH address from the public key
            const keyLen = scriptPubKey[0];
            const pubkey = scriptPubKey.subarray(1, 1 + keyLen);
            const pubkeyHash = (0, hash_1.hash160)(pubkey);
            const version = network === 'mainnet' ? 0x00 : 0x6f;
            return { address: (0, base58_1.base58CheckEncode)(version, pubkeyHash), type };
        }
        case 'op_return':
            return { address: null, type };
        case 'p2ms':
            return { address: null, type };
        default:
            return { address: null, type };
    }
}
//# sourceMappingURL=address.js.map