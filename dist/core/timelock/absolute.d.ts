/**
 * Absolute timelock interpretation.
 * locktime < 500,000,000 → block height
 * locktime >= 500,000,000 → unix timestamp
 */
export interface AbsoluteTimelock {
    raw: number;
    type: 'block_height' | 'unix_timestamp' | 'none';
    value: number;
    description: string;
}
/**
 * Interpret the absolute locktime field.
 */
export declare function interpretAbsoluteTimelock(locktime: number): AbsoluteTimelock;
//# sourceMappingURL=absolute.d.ts.map