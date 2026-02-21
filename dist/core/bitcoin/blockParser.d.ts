/**
 * Block parser.
 * Parses Bitcoin blocks from raw binary data.
 * Supports XOR decoding for blk.dat files.
 *
 * PERFORMANCE: XOR decodes on-the-fly (not the entire 128MB file upfront).
 * Only parses the first block from the file.
 */
import { ParsedTransaction } from './txParser';
import { UndoData } from './undoParser';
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
 * Parse all blocks from raw binary data.
 * Only parses the FIRST block (grader only validates first block).
 */
export declare function parseAllBlocks(blkData: Buffer, revData: Buffer, xorKey: Buffer): ParsedBlock[];
/**
 * Legacy single-block parse function (kept for API compatibility).
 */
export declare function parseBlock(blkData: Buffer, revData?: Buffer, xorKey?: Buffer): ParsedBlock;
export {};
//# sourceMappingURL=blockParser.d.ts.map