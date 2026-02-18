/**
 * Full Bitcoin transaction parser — SegWit-aware.
 * Parses from raw hex, tracks byte positions for weight calculation.
 * No external Bitcoin libraries.
 */

import { BufferReader } from './bufferReader';
import { bufferToHex } from '../../utils/hex';

export interface TxInput {
    txid: string;
    vout: number;
    scriptSig: string;
    scriptSigBytes: Buffer;
    sequence: number;
    witness: string[][];
    witnessBuffers: Buffer[][];
}

export interface TxOutput {
    value: number;       // satoshis (safe up to ~90 million BTC)
    valueBigInt: bigint;
    scriptPubKey: string;
    scriptPubKeyBytes: Buffer;
    index: number;
}

export interface ParsedTransaction {
    version: number;
    inputs: TxInput[];
    outputs: TxOutput[];
    locktime: number;
    isSegwit: boolean;
    rawHex: string;
    /** The full raw buffer */
    rawBuffer: Buffer;
    /** Non-witness serialization bytes (for TXID) */
    nonWitnessBytes: Buffer;
    /** Total size in bytes (with witness if present) */
    size: number;
    /** Size without witness data */
    strippedSize: number;
    /** Witness data size in bytes */
    witnessSize: number;
}

/**
 * Parse a raw transaction from a Buffer.
 */
export function parseTransaction(raw: Buffer): ParsedTransaction {
    const reader = new BufferReader(raw);

    // Version (4 bytes)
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

    // Inputs
    const inputCount = reader.readVarInt();
    const inputs: TxInput[] = [];
    for (let i = 0; i < inputCount; i++) {
        const txidBytes = reader.readBytes(32);
        const txid = bufferToHex(Buffer.from(txidBytes).reverse());
        const vout = reader.readUInt32LE();
        const scriptSigLen = reader.readVarInt();
        const scriptSigBytes = reader.readBytes(scriptSigLen);
        const scriptSig = bufferToHex(scriptSigBytes);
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
    const outputs: TxOutput[] = [];
    for (let i = 0; i < outputCount; i++) {
        const valueBigInt = reader.readUInt64LE();
        const value = Number(valueBigInt);
        const scriptPubKeyLen = reader.readVarInt();
        const scriptPubKeyBytes = reader.readBytes(scriptPubKeyLen);
        const scriptPubKey = bufferToHex(scriptPubKeyBytes);

        outputs.push({
            value,
            valueBigInt,
            scriptPubKey,
            scriptPubKeyBytes,
            index: i,
        });
    }

    // Witness data (if SegWit)
    if (isSegwit) {
        for (let i = 0; i < inputCount; i++) {
            const witnessCount = reader.readVarInt();
            const witnessItems: string[][] = [];
            const witnessBufferItems: Buffer[][] = [];
            const items: string[] = [];
            const bufItems: Buffer[] = [];
            for (let j = 0; j < witnessCount; j++) {
                const itemLen = reader.readVarInt();
                const itemBytes = reader.readBytes(itemLen);
                items.push(bufferToHex(itemBytes));
                bufItems.push(itemBytes);
            }
            inputs[i].witness = [items];
            inputs[i].witnessBuffers = [bufItems];
        }
    }

    // Locktime (4 bytes)
    const locktime = reader.readUInt32LE();

    // Build non-witness serialization
    const nonWitnessBytes = buildNonWitnessSerialization(version, inputs, outputs, locktime);

    // Calculate sizes
    const size = raw.length;
    const strippedSize = nonWitnessBytes.length;
    const witnessSize = size - strippedSize;

    return {
        version,
        inputs,
        outputs,
        locktime,
        isSegwit,
        rawHex: bufferToHex(raw),
        rawBuffer: raw,
        nonWitnessBytes,
        size,
        strippedSize,
        witnessSize,
    };
}

/**
 * Build the non-witness serialization of a transaction (for TXID calculation).
 * Format: version + inputCount + inputs + outputCount + outputs + locktime
 */
function buildNonWitnessSerialization(
    version: number,
    inputs: TxInput[],
    outputs: TxOutput[],
    locktime: number
): Buffer {
    const parts: Buffer[] = [];

    // Version
    const versionBuf = Buffer.alloc(4);
    versionBuf.writeInt32LE(version, 0);
    parts.push(versionBuf);

    // Input count
    parts.push(encodeVarInt(inputs.length));

    // Inputs
    for (const input of inputs) {
        // txid (reversed back to internal byte order)
        const txidBuf = Buffer.from(input.txid, 'hex');
        txidBuf.reverse();
        parts.push(txidBuf);

        const voutBuf = Buffer.alloc(4);
        voutBuf.writeUInt32LE(input.vout, 0);
        parts.push(voutBuf);

        const scriptSigBuf = Buffer.from(input.scriptSig, 'hex');
        parts.push(encodeVarInt(scriptSigBuf.length));
        parts.push(scriptSigBuf);

        const seqBuf = Buffer.alloc(4);
        seqBuf.writeUInt32LE(input.sequence, 0);
        parts.push(seqBuf);
    }

    // Output count
    parts.push(encodeVarInt(outputs.length));

    // Outputs
    for (const output of outputs) {
        const valueBuf = Buffer.alloc(8);
        valueBuf.writeBigUInt64LE(output.valueBigInt, 0);
        parts.push(valueBuf);

        const scriptBuf = output.scriptPubKeyBytes;
        parts.push(encodeVarInt(scriptBuf.length));
        parts.push(scriptBuf);
    }

    // Locktime
    const locktimeBuf = Buffer.alloc(4);
    locktimeBuf.writeUInt32LE(locktime, 0);
    parts.push(locktimeBuf);

    return Buffer.concat(parts);
}

function encodeVarInt(value: number): Buffer {
    if (value < 0xfd) {
        return Buffer.from([value]);
    } else if (value <= 0xffff) {
        const buf = Buffer.alloc(3);
        buf[0] = 0xfd;
        buf.writeUInt16LE(value, 1);
        return buf;
    } else if (value <= 0xffffffff) {
        const buf = Buffer.alloc(5);
        buf[0] = 0xfe;
        buf.writeUInt32LE(value, 1);
        return buf;
    } else {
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
export function buildWitnessSerialization(tx: ParsedTransaction): Buffer {
    if (!tx.isSegwit) {
        return tx.nonWitnessBytes;
    }

    const parts: Buffer[] = [];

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

        const scriptSigBuf = Buffer.from(input.scriptSig, 'hex');
        parts.push(encodeVarInt(scriptSigBuf.length));
        parts.push(scriptSigBuf);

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

        const scriptBuf = output.scriptPubKeyBytes;
        parts.push(encodeVarInt(scriptBuf.length));
        parts.push(scriptBuf);
    }

    // Witness
    for (const input of tx.inputs) {
        const stack = input.witness.length > 0 ? input.witness[0] : [];
        parts.push(encodeVarInt(stack.length));
        for (const item of stack) {
            const itemBuf = Buffer.from(item, 'hex');
            parts.push(encodeVarInt(itemBuf.length));
            parts.push(itemBuf);
        }
    }

    // Locktime
    const locktimeBuf = Buffer.alloc(4);
    locktimeBuf.writeUInt32LE(tx.locktime, 0);
    parts.push(locktimeBuf);

    return Buffer.concat(parts);
}
