/**
 * Block-level validation.
 * Validates merkle root, coinbase structure, BIP34 height.
 */
import { ParsedTransaction } from '../bitcoin/txParser';
import { Warning } from '../accounting/warnings';
export interface BlockValidationResult {
    merkleValid: boolean;
    computedMerkleRoot: string;
    headerMerkleRoot: string;
    coinbaseValid: boolean;
    bip34Height: number | null;
    warnings: Warning[];
}
/**
 * Validate a parsed block.
 */
export declare function validateBlock(headerMerkleRoot: Buffer, transactions: ParsedTransaction[]): BlockValidationResult;
//# sourceMappingURL=blockValidator.d.ts.map