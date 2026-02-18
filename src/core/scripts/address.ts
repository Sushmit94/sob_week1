/**
 * Address derivation from scriptPubKey.
 * Base58Check for P2PKH/P2SH, Bech32 for P2WPKH/P2WSH, Bech32m for P2TR.
 * No external libraries.
 */

import { base58CheckEncode } from '../../utils/base58';
import { encodeSegwitAddress } from '../../utils/bech32';
import { classifyOutputScript, OutputScriptType } from './scriptClassifier';
import { hash160 } from '../../utils/hash';

export interface AddressResult {
    address: string | null;
    type: OutputScriptType;
}

/**
 * Derive address from a scriptPubKey buffer.
 * Returns null for OP_RETURN and other non-addressable scripts.
 * Defaults to mainnet.
 */
export function deriveAddress(
    scriptPubKey: Buffer,
    network: 'mainnet' | 'testnet' = 'mainnet'
): AddressResult {
    const type = classifyOutputScript(scriptPubKey);
    const hrp = network === 'mainnet' ? 'bc' : 'tb';

    switch (type) {
        case 'p2pkh': {
            // scriptPubKey: OP_DUP OP_HASH160 <20> OP_EQUALVERIFY OP_CHECKSIG
            const pubkeyHash = scriptPubKey.subarray(3, 23);
            const version = network === 'mainnet' ? 0x00 : 0x6f;
            return { address: base58CheckEncode(version, pubkeyHash), type };
        }

        case 'p2sh': {
            // scriptPubKey: OP_HASH160 <20> OP_EQUAL
            const scriptHash = scriptPubKey.subarray(2, 22);
            const version = network === 'mainnet' ? 0x05 : 0xc4;
            return { address: base58CheckEncode(version, scriptHash), type };
        }

        case 'p2wpkh': {
            // scriptPubKey: OP_0 <20>
            const witnessProgram = scriptPubKey.subarray(2, 22);
            return { address: encodeSegwitAddress(hrp, 0, witnessProgram), type };
        }

        case 'p2wsh': {
            // scriptPubKey: OP_0 <32>
            const witnessProgram = scriptPubKey.subarray(2, 34);
            return { address: encodeSegwitAddress(hrp, 0, witnessProgram), type };
        }

        case 'p2tr': {
            // scriptPubKey: OP_1 <32>
            const witnessProgram = scriptPubKey.subarray(2, 34);
            return { address: encodeSegwitAddress(hrp, 1, witnessProgram), type };
        }

        case 'p2pk': {
            // scriptPubKey: <pubkey> OP_CHECKSIG
            // Derive P2PKH address from the public key
            const keyLen = scriptPubKey[0];
            const pubkey = scriptPubKey.subarray(1, 1 + keyLen);
            const pubkeyHash = hash160(pubkey);
            const version = network === 'mainnet' ? 0x00 : 0x6f;
            return { address: base58CheckEncode(version, pubkeyHash), type };
        }

        case 'op_return':
            return { address: null, type };

        case 'p2ms':
            return { address: null, type };

        default:
            return { address: null, type };
    }
}
