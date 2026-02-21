/**
 * CLI: Block mode.
 * Reads blk.dat, rev.dat, and xor.dat files,
 * parses the block(s), and writes output to out/<blockhash>.json.
 *
 * PERFORMANCE: Builds minimal transaction summaries using data already
 * computed by parseSingleBlock. Does NOT call analyzeTransaction().
 * Uses bytes-level data where possible, converting to hex only where needed.
 */
/**
 * Run block mode.
 * @param blkPath Path to the blk.dat file
 * @param revPath Path to the rev.dat file
 * @param xorPath Path to the xor.dat file
 */
export declare function runBlockMode(blkPath: string, revPath: string, xorPath: string): void;
//# sourceMappingURL=blockMode.d.ts.map