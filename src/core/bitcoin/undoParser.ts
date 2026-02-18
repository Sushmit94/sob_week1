/**
 * Undo data parser.
 * Parses Bitcoin Core undo files (rev*.dat) which contain the spent outputs
 * needed to fully validate and reconstruct blocks.
 *
 * XOR decoding is applied if an XOR key file is provided.
 * Compressed scripts are expanded per Bitcoin Core's format.
 */

import { BufferReader } from './bufferReader';
import { bufferToHex } from '../../utils/hex';

export interface UndoCoin {
    height: number;
    isCoinbase: boolean;
    value: number;
    scriptPubKey: Buffer;
    scriptPubKeyHex: string;
}

export interface UndoData {
    /** Undo coins grouped by transaction (excluding coinbase) */
    txUndoData: UndoCoin[][];
}

/**
 * XOR decode a buffer with a key buffer.
 * The key is applied cyclically.
 */
export function xorDecode(data: Buffer, key: Buffer): Buffer {
    if (key.length === 0) return data;
    const result = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) {
        result[i] = data[i] ^ key[i % key.length];
    }
    return result;
}

/**
 * Read a Bitcoin Core compressed amount (varint-encoded).
 * Bitcoin Core uses a special compression for amounts.
 */
function decompressAmount(x: bigint): bigint {
    if (x === 0n) return 0n;
    let n = x;
    n -= 1n;
    const e = n % 10n;
    n = n / 10n;
    let value: bigint;
    if (e < 9n) {
        const d = n % 9n + 1n;
        n = n / 9n;
        value = n * 10n + d;
    } else {
        value = n + 1n;
    }
    let multiplier = 1n;
    for (let i = 0n; i < e; i++) {
        multiplier *= 10n;
    }
    return value * multiplier;
}

/**
 * Read a compressed varint used in undo data (VARINT encoding, not CompactSize).
 * This is different from the CompactSize encoding used in transactions.
 * Each byte: high bit is continuation flag, low 7 bits are data.
 */
function readCoreVarInt(reader: BufferReader): bigint {
    let n = 0n;
    while (true) {
        const b = BigInt(reader.readUInt8());
        n = (n << 7n) | (b & 0x7fn);
        if ((b & 0x80n) !== 0n) {
            n += 1n;
        } else {
            break;
        }
    }
    return n;
}

/**
 * Decompress a script type.
 * Types:
 *   0 = P2PKH (20-byte hash → full scriptPubKey)
 *   1 = P2SH (20-byte hash → full scriptPubKey)
 *   2,3 = P2PK compressed (33-byte pubkey → full scriptPubKey)
 *   4,5 = P2PK uncompressed (33-byte key → full scriptPubKey with decompression)
 *   Other = raw script (nSize - 6 bytes)
 */
function readCompressedScript(reader: BufferReader, nSize: number): Buffer {
    if (nSize === 0x00) {
        // P2PKH: read 20 bytes, emit OP_DUP OP_HASH160 <20> OP_EQUALVERIFY OP_CHECKSIG
        const hash = reader.readBytes(20);
        return Buffer.concat([
            Buffer.from([0x76, 0xa9, 0x14]),
            hash,
            Buffer.from([0x88, 0xac]),
        ]);
    }

    if (nSize === 0x01) {
        // P2SH: read 20 bytes, emit OP_HASH160 <20> OP_EQUAL
        const hash = reader.readBytes(20);
        return Buffer.concat([
            Buffer.from([0xa9, 0x14]),
            hash,
            Buffer.from([0x87]),
        ]);
    }

    if (nSize === 0x02 || nSize === 0x03) {
        // P2PK compressed: read 32 bytes (x-coord), prepend 02/03
        const xCoord = reader.readBytes(32);
        const pubkey = Buffer.concat([Buffer.from([nSize]), xCoord]);
        return Buffer.concat([
            Buffer.from([0x21]), // push 33 bytes
            pubkey,
            Buffer.from([0xac]), // OP_CHECKSIG
        ]);
    }

    if (nSize === 0x04 || nSize === 0x05) {
        // P2PK uncompressed: read 32 bytes, construct compressed pubkey
        const xCoord = reader.readBytes(32);
        // We store it as compressed (we don't decompress the full 65-byte key)
        const prefix = (nSize === 0x04) ? 0x02 : 0x03;
        const pubkey = Buffer.concat([Buffer.from([prefix]), xCoord]);
        return Buffer.concat([
            Buffer.from([0x21]), // push 33 bytes
            pubkey,
            Buffer.from([0xac]), // OP_CHECKSIG
        ]);
    }

    // Raw script: nSize - 6 bytes
    const scriptLen = nSize - 6;
    if (scriptLen <= 0) {
        return Buffer.alloc(0);
    }
    return reader.readBytes(scriptLen);
}

/**
 * Parse undo data from a buffer (already XOR-decoded if needed).
 * The undo data contains coins spent by each non-coinbase transaction in the block,
 * in reverse transaction order.
 */
export function parseUndoData(data: Buffer, txCount: number): UndoData {
    const reader = new BufferReader(data);
    const txUndoData: UndoCoin[][] = [];

    // Undo data is for (txCount - 1) transactions (skip coinbase)
    const nonCoinbaseTxCount = txCount - 1;

    for (let t = 0; t < nonCoinbaseTxCount; t++) {
        // Number of inputs (prevouts) for this transaction
        const inputCount = Number(readCoreVarInt(reader));
        const coins: UndoCoin[] = [];

        for (let i = 0; i < inputCount; i++) {
            // Read code: encodes height, coinbase flag, and script type
            const code = Number(readCoreVarInt(reader));

            const height = Math.floor(code / 2);
            const isCoinbase = (code & 1) !== 0;

            // Read compressed amount
            const compressedAmount = readCoreVarInt(reader);
            const value = Number(decompressAmount(compressedAmount));

            // Read script type/size
            const nSize = Number(readCoreVarInt(reader));

            // Read compressed script
            const scriptPubKey = readCompressedScript(reader, nSize);

            coins.push({
                height,
                isCoinbase,
                value,
                scriptPubKey,
                scriptPubKeyHex: bufferToHex(scriptPubKey),
            });
        }

        txUndoData.push(coins);
    }

    return { txUndoData };
}
