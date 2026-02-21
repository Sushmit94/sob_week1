/**
 * Complete Bitcoin opcode table (0x00–0xFF).
 * Unknown opcodes → OP_UNKNOWN_0xNN
 */
export declare function getOpcodeName(byte: number): string;
/**
 * Check if opcode is a direct push (0x01–0x4b).
 */
export declare function isDirectPush(byte: number): boolean;
export declare function isPushData(byte: number): boolean;
export declare function isSmallNum(byte: number): boolean;
export declare function smallNumValue(byte: number): number;
//# sourceMappingURL=opcodeTable.d.ts.map