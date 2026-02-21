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
export declare function parseOpReturn(scriptPubKey: Buffer): OpReturnData | null;
//# sourceMappingURL=opReturn.d.ts.map