"use strict";
/**
 * Structured error handling for Chain Lens.
 * All errors follow the format: { ok: false, error: { code, message } }
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorCodes = void 0;
exports.makeError = makeError;
exports.makeSuccess = makeSuccess;
/**
 * Create a structured error result.
 */
function makeError(code, message) {
    return {
        ok: false,
        error: { code, message },
    };
}
/**
 * Create a success result.
 */
function makeSuccess(data) {
    return { ok: true, data };
}
/**
 * Known error codes.
 */
exports.ErrorCodes = {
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
};
//# sourceMappingURL=error.js.map