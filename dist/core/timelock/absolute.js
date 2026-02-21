"use strict";
/**
 * Absolute timelock interpretation.
 * locktime < 500,000,000 → block height
 * locktime >= 500,000,000 → unix timestamp
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.interpretAbsoluteTimelock = interpretAbsoluteTimelock;
const LOCKTIME_THRESHOLD = 500000000;
/**
 * Interpret the absolute locktime field.
 */
function interpretAbsoluteTimelock(locktime) {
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
//# sourceMappingURL=absolute.js.map