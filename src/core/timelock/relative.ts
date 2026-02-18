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

const SEQUENCE_DISABLE_FLAG = 0x80000000;
const SEQUENCE_TYPE_FLAG = 0x00400000;
const SEQUENCE_MASK = 0x0000ffff;
const GRANULARITY = 512; // seconds

/**
 * Interpret BIP68 relative timelock from sequence number.
 */
export function interpretRelativeTimelock(sequence: number): RelativeTimelock {
    // If bit 31 is set, relative timelock is disabled
    if (sequence & SEQUENCE_DISABLE_FLAG) {
        return {
            sequence,
            enabled: false,
            type: 'disabled',
            value: 0,
            description: 'Relative timelock disabled (bit 31 set)',
        };
    }

    const value = sequence & SEQUENCE_MASK;

    // If bit 22 is set, time-based (in 512-second units)
    if (sequence & SEQUENCE_TYPE_FLAG) {
        const seconds = value * GRANULARITY;
        return {
            sequence,
            enabled: true,
            type: 'time',
            value,
            seconds,
            description: `Relative timelock: ${seconds} seconds (${value} × 512s)`,
        };
    }

    // Block-based
    return {
        sequence,
        enabled: true,
        type: 'blocks',
        value,
        description: `Relative timelock: ${value} blocks`,
    };
}
