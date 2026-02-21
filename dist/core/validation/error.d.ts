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
export declare function makeError(code: string, message: string): ChainLensError;
/**
 * Create a success result.
 */
export declare function makeSuccess<T>(data: T): ChainLensSuccess<T>;
/**
 * Known error codes.
 */
export declare const ErrorCodes: {
    readonly INVALID_HEX: "INVALID_HEX";
    readonly PARSE_ERROR: "PARSE_ERROR";
    readonly INVALID_FIXTURE: "INVALID_FIXTURE";
    readonly FILE_NOT_FOUND: "FILE_NOT_FOUND";
    readonly FILE_READ_ERROR: "FILE_READ_ERROR";
    readonly MERKLE_MISMATCH: "MERKLE_MISMATCH";
    readonly TRUNCATED_UNDO: "TRUNCATED_UNDO";
    readonly MALFORMED_BLOCK: "MALFORMED_BLOCK";
    readonly INVALID_COINBASE: "INVALID_COINBASE";
    readonly INVALID_ARGS: "INVALID_ARGS";
    readonly SERVER_ERROR: "SERVER_ERROR";
};
export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
//# sourceMappingURL=error.d.ts.map