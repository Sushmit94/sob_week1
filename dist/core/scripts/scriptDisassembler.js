"use strict";
/**
 * Script disassembler: convert raw script bytes to ASM string.
 * Supports OP_PUSHDATA1, OP_PUSHDATA2, OP_PUSHDATA4 and all opcodes.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.disassembleScript = disassembleScript;
exports.toAsmString = toAsmString;
exports.disassembleToAsm = disassembleToAsm;
const opcodeTable_1 = require("./opcodeTable");
/**
 * Disassemble a script buffer into individual operations.
 */
function disassembleScript(script) {
    const ops = [];
    let offset = 0;
    while (offset < script.length) {
        const opcode = script[offset];
        offset++;
        if ((0, opcodeTable_1.isDirectPush)(opcode)) {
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
        }
        else if (opcode === 0x4c) {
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
        }
        else if (opcode === 0x4d) {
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
        }
        else if (opcode === 0x4e) {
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
        }
        else {
            ops.push({
                opcode,
                opcodeName: (0, opcodeTable_1.getOpcodeName)(opcode),
            });
        }
    }
    return ops;
}
/**
 * Convert disassembled ops to a human-readable ASM string.
 */
function toAsmString(ops) {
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
function disassembleToAsm(script) {
    return toAsmString(disassembleScript(script));
}
//# sourceMappingURL=scriptDisassembler.js.map