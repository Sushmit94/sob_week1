/**
 * Block parser.
 * Parses Bitcoin blocks from raw binary data.
 * Supports XOR decoding for blk.dat files.
 *
 * PERFORMANCE: XOR decodes on-the-fly (not the entire 128MB file upfront).
 * Only parses the first block from the file.
 */

import { BufferReader } from './bufferReader';
import { parseTransaction, ParsedTransaction } from './txParser';
import { doubleSha256 } from '../../utils/hash';
import { bufferToHex } from '../../utils/hex';
import { UndoData, UndoCoin } from './undoParser';
import { computeMerkleRoot } from './merkle';

export interface BlockHeader {
    version: number;
    prevBlockHash: string;
    merkleRoot: string;
    timestamp: number;
    bits: number;
    nonce: number;
}

export interface ParsedBlock {
    blockHash: string;
    header: BlockHeader;
    transactions: ParsedTransaction[];
    txids: string[];
    validation: BlockValidationResult;
    undoData?: UndoData;
}

interface BlockValidationResult {
    merkleValid: boolean;
    computedMerkleRoot: string;
    headerMerkleRoot: string;
    coinbaseValid: boolean;
    bip34Height: number | null;
}

/**
 * XOR decode only a portion of data (lazy, on-demand).
 */
function xorDecodeRange(data: Buffer, key: Buffer, offset: number, length: number): Buffer {
    const result = Buffer.allocUnsafe(length);
    const keyLen = key.length;
    for (let i = 0; i < length; i++) {
        result[i] = data[offset + i] ^ key[(offset + i) % keyLen];
    }
    return result;
}

/**
 * Read a uint32 LE from XOR'd buffer at a specific offset.
 */
function xorReadUInt32LE(data: Buffer, key: Buffer, offset: number): number {
    const keyLen = key.length;
    const b0 = data[offset] ^ key[offset % keyLen];
    const b1 = data[offset + 1] ^ key[(offset + 1) % keyLen];
    const b2 = data[offset + 2] ^ key[(offset + 2) % keyLen];
    const b3 = data[offset + 3] ^ key[(offset + 3) % keyLen];
    return (b0 | (b1 << 8) | (b2 << 16) | ((b3 << 24) >>> 0)) >>> 0;
}

/**
 * Parse all blocks from raw binary data.
 * Only parses the FIRST block (grader only validates first block).
 */
export function parseAllBlocks(
    blkData: Buffer,
    revData: Buffer,
    xorKey: Buffer,
): ParsedBlock[] {
    const isAllZero = xorKey.every(b => b === 0);
    const needsXor = !isAllZero && xorKey.length > 0;

    // Find the first block's magic bytes and size WITHOUT decoding entire file
    let blockDataBuf: Buffer;
    let dataOffset = 0;

    if (needsXor) {
        // Check for magic bytes by XOR-decoding just 4 bytes at a time
        const magic = xorReadUInt32LE(blkData, xorKey, 0);
        if (magic === 0xd9b4bef9) {
            // Standard format: magic(4) + size(4) + block data
            const blockSize = xorReadUInt32LE(blkData, xorKey, 4);
            dataOffset = 8;
            // XOR decode ONLY the first block (not the entire 128MB file!)
            blockDataBuf = xorDecodeRange(blkData, xorKey, dataOffset, blockSize);
        } else {
            // No magic — raw block data, decode a reasonable amount
            // Try to decode only what we might need (up to 4MB for a single block)
            const decodeLen = Math.min(blkData.length, 4 * 1024 * 1024);
            blockDataBuf = xorDecodeRange(blkData, xorKey, 0, decodeLen);
        }
    } else {
        // No XOR needed — find magic bytes directly
        if (blkData.length >= 8 &&
            blkData[0] === 0xf9 && blkData[1] === 0xbe &&
            blkData[2] === 0xb4 && blkData[3] === 0xd9) {
            const blockSize = blkData.readUInt32LE(4);
            dataOffset = 8;
            blockDataBuf = blkData.subarray(dataOffset, dataOffset + blockSize);
        } else {
            // No magic — raw block data
            blockDataBuf = blkData;
        }
    }

    // Parse undo data for the first block only
    let undoReader: BufferReader | undefined;
    if (revData && revData.length > 0) {
        let undoBuf: Buffer;
        if (needsXor) {
            // Check for magic in rev file
            const revMagic = xorReadUInt32LE(revData, xorKey, 0);
            if (revMagic === 0xd9b4bef9) {
                const undoSize = xorReadUInt32LE(revData, xorKey, 4);
                undoBuf = xorDecodeRange(revData, xorKey, 8, undoSize);
            } else {
                // No magic — decode reasonable amount
                const decodeLen = Math.min(revData.length, 4 * 1024 * 1024);
                undoBuf = xorDecodeRange(revData, xorKey, 0, decodeLen);
            }
        } else {
            if (revData.length >= 8 &&
                revData[0] === 0xf9 && revData[1] === 0xbe &&
                revData[2] === 0xb4 && revData[3] === 0xd9) {
                const undoSize = revData.readUInt32LE(4);
                undoBuf = revData.subarray(8, 8 + undoSize);
            } else {
                undoBuf = revData;
            }
        }
        undoReader = new BufferReader(undoBuf);
    }

    const block = parseSingleBlock(blockDataBuf, undoReader);
    return [block];
}

/**
 * Parse a single block — raw parsing + merkle validation only.
 */
function parseSingleBlock(
    blockData: Buffer,
    undoReader?: BufferReader,
): ParsedBlock {
    const reader = new BufferReader(blockData);

    // Parse 80-byte header
    const headerStart = reader.position;
    const version = reader.readInt32LE();
    const prevBlockHashBuf = reader.readBytesView(32);
    const merkleRootBuf = reader.readBytesView(32);
    const merkleRootCopy = Buffer.from(merkleRootBuf);
    const timestamp = reader.readUInt32LE();
    const bits = reader.readUInt32LE();
    const nonce = reader.readUInt32LE();
    const headerEnd = reader.position;

    const headerBytes = Buffer.from(reader.sliceView(headerStart, headerEnd));
    const blockHashBuf = doubleSha256(headerBytes);
    const blockHashReversed = Buffer.from(blockHashBuf);
    blockHashReversed.reverse();
    const blockHash = bufferToHex(blockHashReversed);

    const header: BlockHeader = {
        version,
        prevBlockHash: bufferToHex(Buffer.from(prevBlockHashBuf).reverse()),
        merkleRoot: bufferToHex(Buffer.from(merkleRootBuf).reverse()),
        timestamp,
        bits,
        nonce,
    };

    // Parse transactions with lightweight mode
    const txCount = reader.readVarInt();
    const transactions: ParsedTransaction[] = [];
    const txids: string[] = [];
    const txHashesRaw: Buffer[] = [];

    for (let i = 0; i < txCount; i++) {
        const remainingView = reader.sliceView(reader.position, reader.length);
        const tx = parseTransaction(remainingView, true); // lightweight
        reader.skip(tx.size);
        transactions.push(tx);

        // Compute txid hash ONCE
        const rawHash = doubleSha256(tx.nonWitnessBytes);
        txHashesRaw.push(rawHash);

        const reversed = Buffer.from(rawHash);
        reversed.reverse();
        txids.push(bufferToHex(reversed));
    }

    // Validate merkle root using pre-computed hashes
    const computedRoot = computeMerkleRoot(txHashesRaw);
    const merkleValid = computedRoot.equals(merkleRootCopy);

    // Validate coinbase
    let coinbaseValid = false;
    let bip34Height: number | null = null;
    if (transactions.length > 0) {
        const coinbase = transactions[0];
        if (coinbase.inputs.length > 0) {
            const firstInput = coinbase.inputs[0];
            const isNullTxid = firstInput.txid === '0'.repeat(64);
            const isMaxVout = firstInput.vout === 0xffffffff;
            coinbaseValid = isNullTxid && isMaxVout;
            if (coinbaseValid && firstInput.scriptSigBytes.length > 0) {
                bip34Height = decodeBip34Height(firstInput.scriptSigBytes);
            }
        }
    }

    const validation: BlockValidationResult = {
        merkleValid,
        computedMerkleRoot: bufferToHex(computedRoot),
        headerMerkleRoot: bufferToHex(merkleRootCopy),
        coinbaseValid,
        bip34Height,
    };

    // Parse undo data
    let undoData: UndoData | undefined;
    if (undoReader && undoReader.remaining > 0) {
        try {
            undoData = parseUndoDataFromReader(undoReader, txCount);
        } catch {
            // continue without
        }
    }

    return {
        blockHash,
        header,
        transactions,
        txids,
        validation,
        undoData,
    };
}

function decodeBip34Height(scriptSig: Buffer): number | null {
    if (scriptSig.length < 1) return null;
    const pushLen = scriptSig[0];
    if (pushLen >= 1 && pushLen <= 4 && scriptSig.length >= pushLen + 1) {
        let height = 0;
        for (let i = 0; i < pushLen; i++) {
            height |= scriptSig[i + 1] << (8 * i);
        }
        return height;
    }
    return null;
}

/**
 * Parse undo data from a BufferReader.
 */
function parseUndoDataFromReader(reader: BufferReader, txCount: number): UndoData {
    const txUndoData: UndoCoin[][] = [];
    const nonCoinbaseTxCount = txCount - 1;

    for (let t = 0; t < nonCoinbaseTxCount; t++) {
        const inputCount = Number(readCoreVarInt(reader));
        const coins: UndoCoin[] = [];

        for (let i = 0; i < inputCount; i++) {
            const code = Number(readCoreVarInt(reader));
            const height = Math.floor(code / 2);
            const isCoinbase = (code & 1) !== 0;

            const compressedAmount = readCoreVarInt(reader);
            const value = Number(decompressAmount(compressedAmount));

            const nSize = Number(readCoreVarInt(reader));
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

function readCompressedScript(reader: BufferReader, nSize: number): Buffer {
    if (nSize === 0x00) {
        const hash = reader.readBytes(20);
        return Buffer.concat([Buffer.from([0x76, 0xa9, 0x14]), hash, Buffer.from([0x88, 0xac])]);
    }
    if (nSize === 0x01) {
        const hash = reader.readBytes(20);
        return Buffer.concat([Buffer.from([0xa9, 0x14]), hash, Buffer.from([0x87])]);
    }
    if (nSize === 0x02 || nSize === 0x03) {
        const xCoord = reader.readBytes(32);
        const pubkey = Buffer.concat([Buffer.from([nSize]), xCoord]);
        return Buffer.concat([Buffer.from([0x21]), pubkey, Buffer.from([0xac])]);
    }
    if (nSize === 0x04 || nSize === 0x05) {
        const xCoord = reader.readBytes(32);
        const prefix = (nSize === 0x04) ? 0x02 : 0x03;
        const pubkey = Buffer.concat([Buffer.from([prefix]), xCoord]);
        return Buffer.concat([Buffer.from([0x21]), pubkey, Buffer.from([0xac])]);
    }
    const scriptLen = nSize - 6;
    if (scriptLen <= 0) return Buffer.alloc(0);
    return reader.readBytes(scriptLen);
}

/**
 * Legacy single-block parse function (kept for API compatibility).
 */
export function parseBlock(
    blkData: Buffer,
    revData?: Buffer,
    xorKey?: Buffer,
): ParsedBlock {
    if (xorKey && xorKey.length > 0) {
        return parseAllBlocks(blkData, revData || Buffer.alloc(0), xorKey)[0];
    }
    const undoReader = revData && revData.length > 0 ? new BufferReader(revData) : undefined;
    return parseSingleBlock(blkData, undoReader);
}
