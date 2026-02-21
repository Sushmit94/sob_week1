/**
 * OP_RETURN parser.
 * Supports multiple push opcodes, concatenates pushes, decodes UTF-8.
 * Detects: omni, opentimestamps, unknown protocols.
 */

export interface OpReturnData {
    raw: string;
    utf8: string | null;
    protocol: 'omni' | 'opentimestamps' | 'unknown';
    pushes: string[];
}

/**
 * Parse an OP_RETURN scriptPubKey.
 * The script starts with 0x6a (OP_RETURN).
 */
export function parseOpReturn(scriptPubKey: Buffer): OpReturnData | null {
    if (scriptPubKey.length === 0 || scriptPubKey[0] !== 0x6a) {
        return null;
    }

    const pushes: Buffer[] = [];
    let offset = 1; // skip OP_RETURN

    while (offset < scriptPubKey.length) {
        const opcode = scriptPubKey[offset];
        offset++;

        if (opcode >= 0x01 && opcode <= 0x4b) {
            // Direct push
            const end = Math.min(offset + opcode, scriptPubKey.length);
            pushes.push(scriptPubKey.subarray(offset, end));
            offset = end;
        } else if (opcode === 0x4c) {
            // OP_PUSHDATA1
            if (offset >= scriptPubKey.length) break;
            const len = scriptPubKey[offset];
            offset++;
            const end = Math.min(offset + len, scriptPubKey.length);
            pushes.push(scriptPubKey.subarray(offset, end));
            offset = end;
        } else if (opcode === 0x4d) {
            // OP_PUSHDATA2
            if (offset + 2 > scriptPubKey.length) break;
            const len = scriptPubKey.readUInt16LE(offset);
            offset += 2;
            const end = Math.min(offset + len, scriptPubKey.length);
            pushes.push(scriptPubKey.subarray(offset, end));
            offset = end;
        } else if (opcode === 0x4e) {
            // OP_PUSHDATA4
            if (offset + 4 > scriptPubKey.length) break;
            const len = scriptPubKey.readUInt32LE(offset);
            offset += 4;
            const end = Math.min(offset + len, scriptPubKey.length);
            pushes.push(scriptPubKey.subarray(offset, end));
            offset = end;
        } else if (opcode === 0x00) {
            // OP_0 → empty push
            pushes.push(Buffer.alloc(0));
        }
        // Other opcodes in OP_RETURN are unusual but we skip them
    }

    const concatenated = Buffer.concat(pushes);
    const raw = concatenated.toString('hex');
    let utf8: string | null = null;
    try {
        const decoder = new TextDecoder('utf-8', { fatal: true });
        utf8 = decoder.decode(concatenated);
    } catch {
        utf8 = null;
    }

    const protocol = detectProtocol(concatenated, pushes);

    return {
        raw,
        utf8,
        protocol,
        pushes: pushes.map((p) => p.toString('hex')),
    };
}

/**
 * Detect known OP_RETURN protocols.
 */
function detectProtocol(data: Buffer, pushes: Buffer[]): 'omni' | 'opentimestamps' | 'unknown' {
    // Omni Layer: starts with "omni" or hex 6f6d6e69
    if (data.length >= 4) {
        const prefix = data.subarray(0, 4).toString('ascii');
        if (prefix === 'omni') return 'omni';
    }

    // Also check first push for Omni
    if (pushes.length > 0 && pushes[0].length >= 4) {
        const prefix = pushes[0].subarray(0, 4).toString('ascii');
        if (prefix === 'omni') return 'omni';
    }

    // OpenTimestamps: data starts with 0109f91102
    if (data.length >= 5) {
        const hex = data.toString('hex');
        if (hex.startsWith('0109f91102')) return 'opentimestamps';
    }

    return 'unknown';
}
