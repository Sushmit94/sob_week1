/**
 * Structured error handling for Chain Lens.
 * All errors follow the format: { ok: false, error: { code, message } }
 */

export interface ChainLensError {
    ok: false;
    error: {
        code: string;
        message: string;
    };
}

export interface ChainLensSuccess<T> {
    ok: true;
    data: T;
}

export type ChainLensResult<T> = ChainLensSuccess<T> | ChainLensError;

/**
 * Create a structured error result.
 */
export function makeError(code: string, message: string): ChainLensError {
    return {
        ok: false,
        error: { code, message },
    };
}

/**
 * Create a success result.
 */
export function makeSuccess<T>(data: T): ChainLensSuccess<T> {
    return { ok: true, data };
}

/**
 * Known error codes.
 */
export const ErrorCodes = {
    INVALID_HEX: 'INVALID_HEX',
    PARSE_ERROR: 'PARSE_ERROR',
    INVALID_FIXTURE: 'INVALID_FIXTURE',
    FILE_NOT_FOUND: 'FILE_NOT_FOUND',
    FILE_READ_ERROR: 'FILE_READ_ERROR',
    MERKLE_MISMATCH: 'MERKLE_MISMATCH',
    TRUNCATED_UNDO: 'TRUNCATED_UNDO',
    MALFORMED_BLOCK: 'MALFORMED_BLOCK',
    INVALID_COINBASE: 'INVALID_COINBASE',
    INVALID_ARGS: 'INVALID_ARGS',
    SERVER_ERROR: 'SERVER_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
