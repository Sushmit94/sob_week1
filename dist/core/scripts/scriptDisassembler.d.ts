/**
 * Script disassembler: convert raw script bytes to ASM string.
 * Supports OP_PUSHDATA1, OP_PUSHDATA2, OP_PUSHDATA4 and all opcodes.
 */
export interface DisassembledOp {
    opcode: number;
    opcodeName: string;
    data?: Buffer;
    dataHex?: string;
}
/**
 * Disassemble a script buffer into individual operations.
 */
export declare function disassembleScript(script: Buffer): DisassembledOp[];
/**
 * Convert disassembled ops to a human-readable ASM string.
 */
export declare function toAsmString(ops: DisassembledOp[]): string;
/**
 * Disassemble and return ASM string directly.
 */
export declare function disassembleToAsm(script: Buffer): string;
//# sourceMappingURL=scriptDisassembler.d.ts.map