/**
 * Script disassembler: convert raw script bytes to ASM string.
 * Supports OP_PUSHDATA1, OP_PUSHDATA2, OP_PUSHDATA4 and all opcodes.
 */

import { getOpcodeName, isDirectPush } from './opcodeTable';

export interface DisassembledOp {
    opcode: number;
    opcodeName: string;
    data?: Buffer;
    dataHex?: string;
}

/**
 * Disassemble a script buffer into individual operations.
 */
export function disassembleScript(script: Buffer): DisassembledOp[] {
    const ops: DisassembledOp[] = [];
    let offset = 0;

    while (offset < script.length) {
        const opcode = script[offset];
        offset++;

        if (isDirectPush(opcode)) {
            // Direct push: opcode is the number of bytes to push
            const len = opcode;
            if (offset + len > script.length) {
                ops.push({
                    opcode,
                    opcodeName: `OP_PUSHBYTES_${len}`,
                    dataHex: '[TRUNCATED]',
                });
                break;
            }
            const data = script.subarray(offset, offset + len);
            offset += len;
            ops.push({
                opcode,
                opcodeName: `OP_PUSHBYTES_${len}`,
                data: Buffer.from(data),
                dataHex: data.toString('hex'),
            });
        } else if (opcode === 0x4c) {
            // OP_PUSHDATA1: next 1 byte is length
            if (offset >= script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA1', dataHex: '[TRUNCATED]' });
                break;
            }
            const len = script[offset];
            offset++;
            if (offset + len > script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA1', dataHex: '[TRUNCATED]' });
                break;
            }
            const data = script.subarray(offset, offset + len);
            offset += len;
            ops.push({
                opcode,
                opcodeName: 'OP_PUSHDATA1',
                data: Buffer.from(data),
                dataHex: data.toString('hex'),
            });
        } else if (opcode === 0x4d) {
            // OP_PUSHDATA2: next 2 bytes (LE) is length
            if (offset + 2 > script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA2', dataHex: '[TRUNCATED]' });
                break;
            }
            const len = script.readUInt16LE(offset);
            offset += 2;
            if (offset + len > script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA2', dataHex: '[TRUNCATED]' });
                break;
            }
            const data = script.subarray(offset, offset + len);
            offset += len;
            ops.push({
                opcode,
                opcodeName: 'OP_PUSHDATA2',
                data: Buffer.from(data),
                dataHex: data.toString('hex'),
            });
        } else if (opcode === 0x4e) {
            // OP_PUSHDATA4: next 4 bytes (LE) is length
            if (offset + 4 > script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA4', dataHex: '[TRUNCATED]' });
                break;
            }
            const len = script.readUInt32LE(offset);
            offset += 4;
            if (offset + len > script.length) {
                ops.push({ opcode, opcodeName: 'OP_PUSHDATA4', dataHex: '[TRUNCATED]' });
                break;
            }
            const data = script.subarray(offset, offset + len);
            offset += len;
            ops.push({
                opcode,
                opcodeName: 'OP_PUSHDATA4',
                data: Buffer.from(data),
                dataHex: data.toString('hex'),
            });
        } else {
            ops.push({
                opcode,
                opcodeName: getOpcodeName(opcode),
            });
        }
    }

    return ops;
}

/**
 * Convert disassembled ops to a human-readable ASM string.
 */
export function toAsmString(ops: DisassembledOp[]): string {
    return ops
        .map((op) => {
            if (op.dataHex && op.dataHex !== '[TRUNCATED]') {
                return `${op.opcodeName} ${op.dataHex}`;
            }
            if (op.dataHex === '[TRUNCATED]') {
                return `${op.opcodeName} [TRUNCATED]`;
            }
            return op.opcodeName;
        })
        .join(' ');
}

/**
 * Disassemble and return ASM string directly.
 */
export function disassembleToAsm(script: Buffer): string {
    return toAsmString(disassembleScript(script));
}
