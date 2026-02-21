"use strict";
/**
 * Full Bitcoin transaction parser — SegWit-aware.
 * Parses from raw hex, tracks byte positions for weight calculation.
 * No external Bitcoin libraries.
 *
 * PERFORMANCE: Supports a lightweight mode for batch block processing
 * that skips unused hex conversions and buffer copies.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseTransaction = parseTransaction;
exports.buildWitnessSerialization = buildWitnessSerialization;
const bufferReader_1 = require("./bufferReader");
/**
 * Parse a raw transaction from a Buffer.
 * @param raw The raw transaction bytes
 * @param lightweight If true, skip rawHex/rawBuffer and defer some hex conversions for speed
 */
function parseTransaction(raw, lightweight = false) {
    const reader = new bufferReader_1.BufferReader(raw);
    // Version (4 bytes)
    const versionStart = reader.position;
    const version = reader.readInt32LE();
    // Check for SegWit marker (0x00) + flag (0x01)
    let isSegwit = false;
    const marker = reader.peekUInt8();
    if (marker === 0x00) {
        reader.readUInt8(); // consume marker
        const flag = reader.readUInt8();
        if (flag !== 0x01) {
            throw new Error(`Invalid SegWit flag: 0x${flag.toString(16)}`);
        }
        isSegwit = true;
    }
    // Track position for non-witness extraction
    const inputsStart = reader.position;
    // Inputs
    const inputCount = reader.readVarInt();
    const inputs = [];
    for (let i = 0; i < inputCount; i++) {
        // Use a view instead of copy for txid bytes
        const txidView = reader.readBytesView(32);
        const txidReversed = Buffer.from(txidView);
        txidReversed.reverse();
        const txid = txidReversed.toString('hex');
        const vout = reader.readUInt32LE();
        const scriptSigLen = reader.readVarInt();
        const scriptSigBytes = lightweight ? reader.readBytesView(scriptSigLen) : reader.readBytes(scriptSigLen);
        const scriptSig = lightweight ? '' : scriptSigBytes.toString('hex');
        const sequence = reader.readUInt32LE();
        inputs.push({
            txid,
            vout,
            scriptSig,
            scriptSigBytes,
            sequence,
            witness: [],
            witnessBuffers: [],
        });
    }
    // Outputs
    const outputCount = reader.readVarInt();
    const outputs = [];
    for (let i = 0; i < outputCount; i++) {
        const valueBigInt = reader.readUInt64LE();
        const value = Number(valueBigInt);
        const scriptPubKeyLen = reader.readVarInt();
        const scriptPubKeyBytes = reader.readBytes(scriptPubKeyLen);
        const scriptPubKey = lightweight ? '' : scriptPubKeyBytes.toString('hex');
        outputs.push({
            value,
            valueBigInt,
            scriptPubKey,
            scriptPubKeyBytes,
            index: i,
        });
    }
    // Track position after outputs (before witness)
    const afterOutputs = reader.position;
    // Witness data (if SegWit)
    if (isSegwit) {
        for (let i = 0; i < inputCount; i++) {
            const witnessCount = reader.readVarInt();
            if (lightweight) {
                // In lightweight mode, just skip witness bytes without converting to hex
                const bufItems = [];
                const items = [];
                for (let j = 0; j < witnessCount; j++) {
                    const itemLen = reader.readVarInt();
                    const itemBytes = reader.readBytesView(itemLen);
                    bufItems.push(itemBytes);
                    items.push(''); // placeholder
                }
                inputs[i].witness = [items];
                inputs[i].witnessBuffers = [bufItems];
            }
            else {
                const items = [];
                const bufItems = [];
                for (let j = 0; j < witnessCount; j++) {
                    const itemLen = reader.readVarInt();
                    const itemBytes = reader.readBytes(itemLen);
                    items.push(itemBytes.toString('hex'));
                    bufItems.push(itemBytes);
                }
                inputs[i].witness = [items];
                inputs[i].witnessBuffers = [bufItems];
            }
        }
    }
    // Locktime (4 bytes)
    const locktime = reader.readUInt32LE();
    const txEnd = reader.position;
    // Build non-witness serialization by slicing from raw buffer
    let nonWitnessBytes;
    if (!isSegwit) {
        nonWitnessBytes = Buffer.from(raw.subarray(0, txEnd));
    }
    else {
        const versionBuf = raw.subarray(versionStart, versionStart + 4);
        const ioData = raw.subarray(inputsStart, afterOutputs);
        const locktimeBuf = raw.subarray(txEnd - 4, txEnd);
        nonWitnessBytes = Buffer.concat([versionBuf, ioData, locktimeBuf]);
    }
    const size = txEnd;
    const strippedSize = nonWitnessBytes.length;
    const witnessSize = size - strippedSize;
    return {
        version,
        inputs,
        outputs,
        locktime,
        isSegwit,
        rawHex: lightweight ? '' : raw.subarray(0, size).toString('hex'),
        rawBuffer: lightweight ? Buffer.alloc(0) : Buffer.from(raw.subarray(0, size)),
        nonWitnessBytes,
        size,
        strippedSize,
        witnessSize,
    };
}
function encodeVarInt(value) {
    if (value < 0xfd) {
        return Buffer.from([value]);
    }
    else if (value <= 0xffff) {
        const buf = Buffer.alloc(3);
        buf[0] = 0xfd;
        buf.writeUInt16LE(value, 1);
        return buf;
    }
    else if (value <= 0xffffffff) {
        const buf = Buffer.alloc(5);
        buf[0] = 0xfe;
        buf.writeUInt32LE(value, 1);
        return buf;
    }
    else {
        const buf = Buffer.alloc(9);
        buf[0] = 0xff;
        buf.writeUInt32LE(value & 0xffffffff, 1);
        buf.writeUInt32LE(Math.floor(value / 0x100000000), 5);
        return buf;
    }
}
/**
 * Build the full SegWit serialization (for WTXID computation).
 */
function buildWitnessSerialization(tx) {
    if (!tx.isSegwit) {
        return tx.nonWitnessBytes;
    }
    const parts = [];
    // Version
    const versionBuf = Buffer.alloc(4);
    versionBuf.writeInt32LE(tx.version, 0);
    parts.push(versionBuf);
    // SegWit marker + flag
    parts.push(Buffer.from([0x00, 0x01]));
    // Input count
    parts.push(encodeVarInt(tx.inputs.length));
    // Inputs
    for (const input of tx.inputs) {
        const txidBuf = Buffer.from(input.txid, 'hex');
        txidBuf.reverse();
        parts.push(txidBuf);
        const voutBuf = Buffer.alloc(4);
        voutBuf.writeUInt32LE(input.vout, 0);
        parts.push(voutBuf);
        // Use scriptSigBytes directly since scriptSig might be empty in lightweight mode
        parts.push(encodeVarInt(input.scriptSigBytes.length));
        parts.push(Buffer.from(input.scriptSigBytes));
        const seqBuf = Buffer.alloc(4);
        seqBuf.writeUInt32LE(input.sequence, 0);
        parts.push(seqBuf);
    }
    // Output count
    parts.push(encodeVarInt(tx.outputs.length));
    // Outputs
    for (const output of tx.outputs) {
        const valueBuf = Buffer.alloc(8);
        valueBuf.writeBigUInt64LE(output.valueBigInt, 0);
        parts.push(valueBuf);
        parts.push(encodeVarInt(output.scriptPubKeyBytes.length));
        parts.push(Buffer.from(output.scriptPubKeyBytes));
    }
    // Witness — use witnessBuffers directly
    for (const input of tx.inputs) {
        const bufStack = input.witnessBuffers.length > 0 ? input.witnessBuffers[0] : [];
        parts.push(encodeVarInt(bufStack.length));
        for (const itemBuf of bufStack) {
            parts.push(encodeVarInt(itemBuf.length));
            parts.push(Buffer.from(itemBuf));
        }
    }
    // Locktime
    const locktimeBuf = Buffer.alloc(4);
    locktimeBuf.writeUInt32LE(tx.locktime, 0);
    parts.push(locktimeBuf);
    return Buffer.concat(parts);
}
//# sourceMappingURL=txParser.js.map