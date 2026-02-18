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

const LOCKTIME_THRESHOLD = 500000000;

/**
 * Interpret the absolute locktime field.
 */
export function interpretAbsoluteTimelock(locktime: number): AbsoluteTimelock {
    if (locktime === 0) {
        return {
            raw: locktime,
            type: 'none',
            value: 0,
            description: 'No absolute timelock (locktime = 0)',
        };
    }

    if (locktime < LOCKTIME_THRESHOLD) {
        return {
            raw: locktime,
            type: 'block_height',
            value: locktime,
            description: `Transaction locked until block height ${locktime}`,
        };
    }

    const date = new Date(locktime * 1000);
    return {
        raw: locktime,
        type: 'unix_timestamp',
        value: locktime,
        description: `Transaction locked until ${date.toISOString()} (unix: ${locktime})`,
    };
}
