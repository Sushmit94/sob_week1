/**
 * Script type classification.
 *
 * Outputs: p2pkh, p2sh, p2wpkh, p2wsh, p2tr, op_return, p2pk, p2ms, unknown
 * Inputs:  p2pkh, p2sh-p2wpkh, p2sh-p2wsh, p2wpkh, p2wsh, p2tr_keypath, p2tr_scriptpath, unknown
 */

export type OutputScriptType =
    | 'p2pkh'
    | 'p2sh'
    | 'p2wpkh'
    | 'p2wsh'
    | 'p2tr'
    | 'op_return'
    | 'p2pk'
    | 'p2ms'
    | 'unknown';

export type InputScriptType =
    | 'p2pkh'
    | 'p2sh-p2wpkh'
    | 'p2sh-p2wsh'
    | 'p2wpkh'
    | 'p2wsh'
    | 'p2tr_keypath'
    | 'p2tr_scriptpath'
    | 'coinbase'
    | 'unknown';

/**
 * Classify an output scriptPubKey.
 */
export function classifyOutputScript(scriptPubKey: Buffer): OutputScriptType {
    const len = scriptPubKey.length;

    // P2PKH: OP_DUP OP_HASH160 <20 bytes> OP_EQUALVERIFY OP_CHECKSIG
    // 76 a9 14 <20> 88 ac
    if (
        len === 25 &&
        scriptPubKey[0] === 0x76 &&
        scriptPubKey[1] === 0xa9 &&
        scriptPubKey[2] === 0x14 &&
        scriptPubKey[23] === 0x88 &&
        scriptPubKey[24] === 0xac
    ) {
        return 'p2pkh';
    }

    // P2SH: OP_HASH160 <20 bytes> OP_EQUAL
    // a9 14 <20> 87
    if (
        len === 23 &&
        scriptPubKey[0] === 0xa9 &&
        scriptPubKey[1] === 0x14 &&
        scriptPubKey[22] === 0x87
    ) {
        return 'p2sh';
    }

    // P2WPKH: OP_0 <20 bytes>
    // 00 14 <20>
    if (
        len === 22 &&
        scriptPubKey[0] === 0x00 &&
        scriptPubKey[1] === 0x14
    ) {
        return 'p2wpkh';
    }

    // P2WSH: OP_0 <32 bytes>
    // 00 20 <32>
    if (
        len === 34 &&
        scriptPubKey[0] === 0x00 &&
        scriptPubKey[1] === 0x20
    ) {
        return 'p2wsh';
    }

    // P2TR: OP_1 <32 bytes>
    // 51 20 <32>
    if (
        len === 34 &&
        scriptPubKey[0] === 0x51 &&
        scriptPubKey[1] === 0x20
    ) {
        return 'p2tr';
    }

    // OP_RETURN: 6a ...
    if (len > 0 && scriptPubKey[0] === 0x6a) {
        return 'op_return';
    }

    // P2PK: <33|65 bytes pubkey> OP_CHECKSIG
    if (
        len > 1 &&
        scriptPubKey[len - 1] === 0xac
    ) {
        const keyLen = scriptPubKey[0];
        if ((keyLen === 33 || keyLen === 65) && len === keyLen + 2) {
            return 'p2pk';
        }
    }

    // P2MS: OP_m <pubkeys...> OP_n OP_CHECKMULTISIG
    if (
        len > 3 &&
        scriptPubKey[len - 1] === 0xae &&
        scriptPubKey[0] >= 0x51 &&
        scriptPubKey[0] <= 0x60
    ) {
        return 'p2ms';
    }

    return 'unknown';
}

/**
 * Classify an input based on scriptSig, witness, and (optionally) the prevout scriptPubKey.
 */
export function classifyInputScript(
    scriptSig: Buffer,
    witness: string[],
    prevoutScriptPubKey?: Buffer
): InputScriptType {
    const hasScriptSig = scriptSig.length > 0;
    const hasWitness = witness.length > 0;

    // If we know the prevout, use it for precise detection
    if (prevoutScriptPubKey) {
        const outputType = classifyOutputScript(prevoutScriptPubKey);

        if (outputType === 'p2tr') {
            if (hasWitness) {
                return classifyTaprootInput(witness);
            }
            return 'unknown';
        }

        if (outputType === 'p2wpkh') return 'p2wpkh';
        if (outputType === 'p2wsh') return 'p2wsh';

        if (outputType === 'p2sh') {
            // Check for nested SegWit
            if (hasWitness && hasScriptSig) {
                // scriptSig should be a single push of the witness program
                const redeemScript = extractRedeemScript(scriptSig);
                if (redeemScript) {
                    if (redeemScript.length === 22 && redeemScript[0] === 0x00 && redeemScript[1] === 0x14) {
                        return 'p2sh-p2wpkh';
                    }
                    if (redeemScript.length === 34 && redeemScript[0] === 0x00 && redeemScript[1] === 0x20) {
                        return 'p2sh-p2wsh';
                    }
                }
            }
            return 'unknown'; // plain P2SH — we don't have a specific input type for it
        }

        if (outputType === 'p2pkh') return 'p2pkh';
    }

    // Heuristic-based classification (no prevout available)

    // Coinbase: input.txid = 0000...0000, vout = 0xFFFFFFFF
    // This is typically checked at a higher level, but we handle it here
    if (!hasScriptSig && !hasWitness) {
        return 'unknown';
    }

    // Pure witness, no scriptSig → native SegWit
    if (!hasScriptSig && hasWitness) {
        if (witness.length === 2) {
            // P2WPKH: [sig, pubkey]
            const pubkey = witness[1];
            if (pubkey.length === 66 || pubkey.length === 130) {
                return 'p2wpkh';
            }
        }
        if (witness.length >= 2) {
            // Check for taproot
            const lastItem = witness[witness.length - 1];
            if (lastItem.length >= 66) {
                const firstByte = parseInt(lastItem.substring(0, 2), 16);
                if (firstByte === 0xc0 || firstByte === 0xc1) {
                    return 'p2tr_scriptpath';
                }
            }
            // Taproot keypath: single witness item of 64 bytes (Schnorr sig)
            if (witness.length === 1 && witness[0].length === 128) {
                return 'p2tr_keypath';
            }
            // P2WSH: witness stack ending with script
            return 'p2wsh';
        }
        // Taproot keypath: single 64-byte signature
        if (witness.length === 1 && witness[0].length === 128) {
            return 'p2tr_keypath';
        }
        return 'unknown';
    }

    // scriptSig + witness → wrapped SegWit
    if (hasScriptSig && hasWitness) {
        const redeemScript = extractRedeemScript(scriptSig);
        if (redeemScript) {
            if (redeemScript.length === 22 && redeemScript[0] === 0x00 && redeemScript[1] === 0x14) {
                return 'p2sh-p2wpkh';
            }
            if (redeemScript.length === 34 && redeemScript[0] === 0x00 && redeemScript[1] === 0x20) {
                return 'p2sh-p2wsh';
            }
        }
        return 'unknown';
    }

    // scriptSig only → legacy
    if (hasScriptSig && !hasWitness) {
        // Check for P2PKH pattern: <sig> <pubkey>
        // Simple heuristic: if scriptSig starts with a push
        return 'p2pkh';
    }

    return 'unknown';
}

/**
 * Classify a Taproot input from witness data.
 */
function classifyTaprootInput(witness: string[]): InputScriptType {
    // Keypath: single 64-byte Schnorr signature (or 65 with sighash byte)
    if (witness.length === 1) {
        const sigLen = witness[0].length / 2;
        if (sigLen === 64 || sigLen === 65) {
            return 'p2tr_keypath';
        }
    }

    // Scriptpath: last witness item is a control block (starts 0xc0 or 0xc1)
    if (witness.length >= 2) {
        const lastItem = witness[witness.length - 1];
        if (lastItem.length >= 2) {
            const firstByte = parseInt(lastItem.substring(0, 2), 16);
            if ((firstByte & 0xfe) === 0xc0) {
                return 'p2tr_scriptpath';
            }
        }
    }

    return 'p2tr_keypath'; // default to keypath if witness present on p2tr
}

/**
 * Extract the redeem script from a scriptSig (last push).
 */
function extractRedeemScript(scriptSig: Buffer): Buffer | null {
    if (scriptSig.length === 0) return null;

    // Walk through pushes to find the last one
    let offset = 0;
    let lastPush: Buffer | null = null;

    while (offset < scriptSig.length) {
        const opcode = scriptSig[offset];
        offset++;

        if (opcode >= 0x01 && opcode <= 0x4b) {
            if (offset + opcode > scriptSig.length) return null;
            lastPush = scriptSig.subarray(offset, offset + opcode);
            offset += opcode;
        } else if (opcode === 0x4c) {
            if (offset >= scriptSig.length) return null;
            const len = scriptSig[offset];
            offset++;
            if (offset + len > scriptSig.length) return null;
            lastPush = scriptSig.subarray(offset, offset + len);
            offset += len;
        } else if (opcode === 0x4d) {
            if (offset + 2 > scriptSig.length) return null;
            const len = scriptSig.readUInt16LE(offset);
            offset += 2;
            if (offset + len > scriptSig.length) return null;
            lastPush = scriptSig.subarray(offset, offset + len);
            offset += len;
        } else if (opcode === 0x4e) {
            if (offset + 4 > scriptSig.length) return null;
            const len = scriptSig.readUInt32LE(offset);
            offset += 4;
            if (offset + len > scriptSig.length) return null;
            lastPush = scriptSig.subarray(offset, offset + len);
            offset += len;
        }
        // For non-push opcodes, we just skip them
    }

    return lastPush ? Buffer.from(lastPush) : null;
}
