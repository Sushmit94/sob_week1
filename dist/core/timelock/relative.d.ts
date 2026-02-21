/**
 * BIP68 relative timelock interpretation.
 *
 * Bit 31 (0x80000000): disable flag
 * Bit 22 (0x00400000): type flag (0=blocks, 1=time)
 * Lower 16 bits (0x0000FFFF): value
 * Time-based: multiply by 512 seconds
 */
export interface RelativeTimelock {
    sequence: number;
    enabled: boolean;
    type: 'blocks' | 'time' | 'disabled';
    value: number;
    seconds?: number;
    description: string;
}
/**
 * Interpret BIP68 relative timelock from sequence number.
 */
export declare function interpretRelativeTimelock(sequence: number): RelativeTimelock;
//# sourceMappingURL=relative.d.ts.map