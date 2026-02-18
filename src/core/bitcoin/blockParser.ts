/**
 * Block parser.
 * Parses a Bitcoin block from raw binary data.
 * Supports XOR decoding for blk.dat files.
 */

import { BufferReader } from './bufferReader';
import { parseTransaction, ParsedTransaction } from './txParser';
import { doubleSha256 } from '../../utils/hash';
import { bufferToHex } from '../../utils/hex';
import { xorDecode, parseUndoData, UndoData, UndoCoin } from './undoParser';
import { computeTxid } from './txid';
import { calculateWeight } from './weight';
import { computeMerkleRoot } from './merkle';
import { validateBlock, BlockValidationResult } from '../validation/blockValidator';
import { classifyOutputScript, OutputScriptType } from '../scripts/scriptClassifier';
import { deriveAddress } from '../scripts/address';
import { calculateFee, FeeResult } from '../accounting/fee';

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
    coinbase: {
        txid: string;
        bip34Height: number | null;
        outputs: {
            value: number;
            address: string | null;
            scriptType: OutputScriptType;
        }[];
    };
    summary: {
        txCount: number;
        totalWeight: number;
        totalFees: number;
        averageFeeRate: string;
        scriptTypeSummary: Record<string, number>;
    };
    undoAvailable: boolean;
}

/**
 * Parse a block from raw binary data.
 * @param blkData Raw block data (possibly XOR-encoded)
 * @param revData Raw undo/rev data (possibly XOR-encoded)
 * @param xorKey XOR key data (if applicable)
 */
export function parseBlock(
    blkData: Buffer,
    revData?: Buffer,
    xorKey?: Buffer,
): ParsedBlock {
    // XOR decode if key provided
    let blockBuf = blkData;
    if (xorKey && xorKey.length > 0) {
        blockBuf = xorDecode(blkData, xorKey);
    }

    let undoBuf: Buffer | undefined;
    if (revData && xorKey && xorKey.length > 0) {
        undoBuf = xorDecode(revData, xorKey);
    } else if (revData) {
        undoBuf = revData;
    }

    const reader = new BufferReader(blockBuf);

    // Check for network magic bytes (optional, skip if present)
    const possibleMagic = reader.peekBytes(4);
    if (
        possibleMagic[0] === 0xf9 &&
        possibleMagic[1] === 0xbe &&
        possibleMagic[2] === 0xb4 &&
        possibleMagic[3] === 0xd9
    ) {
        reader.skip(4); // magic
        reader.skip(4); // block size
    }

    // Parse 80-byte header
    const headerStart = reader.position;
    const version = reader.readInt32LE();
    const prevBlockHashBuf = reader.readBytes(32);
    const merkleRootBuf = reader.readBytes(32);
    const timestamp = reader.readUInt32LE();
    const bits = reader.readUInt32LE();
    const nonce = reader.readUInt32LE();
    const headerEnd = reader.position;

    const headerBytes = reader.sliceFrom(headerStart, headerEnd);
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

    // Parse transactions
    const txCount = reader.readVarInt();
    const transactions: ParsedTransaction[] = [];
    const txids: string[] = [];

    for (let i = 0; i < txCount; i++) {
        const txStart = reader.position;
        // We need to find where this transaction ends
        // Parse it from the remaining buffer and then advance our reader
        const remainingBuf = reader.sliceFrom(reader.position, reader.length);
        const tx = parseTransaction(remainingBuf);
        // Actually, we need to figure out how many bytes the tx consumed
        // The tx.size gives us the total serialized size
        reader.skip(tx.size);
        transactions.push(tx);
        txids.push(computeTxid(tx));
    }

    // Validate block
    const validation = validateBlock(merkleRootBuf, transactions);

    // Parse undo data if available
    let undoData: UndoData | undefined;
    if (undoBuf && undoBuf.length > 0) {
        try {
            undoData = parseUndoData(undoBuf, txCount);
        } catch {
            // Undo parsing failed — we continue without it
        }
    }

    // Process coinbase
    const coinbaseTx = transactions[0];
    const coinbaseTxid = txids[0];
    const coinbase = {
        txid: coinbaseTxid,
        bip34Height: validation.bip34Height,
        outputs: coinbaseTx.outputs.map((out) => {
            const addrResult = deriveAddress(out.scriptPubKeyBytes);
            return {
                value: out.value,
                address: addrResult.address,
                scriptType: addrResult.type,
            };
        }),
    };

    // Calculate fees and summary
    let totalFees = 0;
    let totalWeight = 0;
    const scriptTypeSummary: Record<string, number> = {};

    for (let t = 0; t < transactions.length; t++) {
        const tx = transactions[t];
        const weightInfo = calculateWeight(tx);
        totalWeight += weightInfo.weight;

        // Classify outputs
        for (const out of tx.outputs) {
            const scriptType = classifyOutputScript(out.scriptPubKeyBytes);
            scriptTypeSummary[scriptType] = (scriptTypeSummary[scriptType] || 0) + 1;
        }

        // Calculate fee using undo data (skip coinbase)
        if (t > 0 && undoData && undoData.txUndoData[t - 1]) {
            const prevoutValues = undoData.txUndoData[t - 1].map((c) => c.value);
            const feeResult = calculateFee(tx, prevoutValues);
            if (feeResult) {
                totalFees += feeResult.fee;
            }
        }
    }

    const totalVbytes = Math.ceil(totalWeight / 4);
    const averageFeeRate = totalVbytes > 0 && transactions.length > 1
        ? (totalFees / totalVbytes).toFixed(2)
        : '0.00';

    return {
        blockHash,
        header,
        transactions,
        txids,
        validation,
        coinbase,
        summary: {
            txCount,
            totalWeight,
            totalFees,
            averageFeeRate,
            scriptTypeSummary,
        },
        undoAvailable: !!undoData,
    };
}
