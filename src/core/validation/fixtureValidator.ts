/**
 * Fixture and raw hex validation.
 * Validates the structure of JSON fixtures before parsing.
 */

import { makeError, makeSuccess, ChainLensResult, ErrorCodes } from './error';

export interface TransactionFixture {
    raw_hex: string;
    prevouts?: {
        value: number;
        scriptPubKey: string;
    }[];
}

/**
 * Validate a JSON fixture object.
 */
export function validateFixture(data: unknown): ChainLensResult<TransactionFixture> {
    if (!data || typeof data !== 'object') {
        return makeError(ErrorCodes.INVALID_FIXTURE, 'Fixture must be a JSON object');
    }

    const obj = data as Record<string, unknown>;

    if (typeof obj.raw_hex !== 'string') {
        return makeError(ErrorCodes.INVALID_FIXTURE, 'Fixture must contain a "raw_hex" string field');
    }

    const rawHex = obj.raw_hex as string;

    // Validate hex
    const cleaned = rawHex.replace(/\s+/g, '');
    if (cleaned.length === 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_hex is empty');
    }
    if (cleaned.length % 2 !== 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_hex has odd length');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_hex contains non-hex characters');
    }

    const result: TransactionFixture = { raw_hex: cleaned };

    // Validate prevouts (optional)
    if (obj.prevouts !== undefined) {
        if (!Array.isArray(obj.prevouts)) {
            return makeError(ErrorCodes.INVALID_FIXTURE, '"prevouts" must be an array');
        }

        const prevouts: { value: number; scriptPubKey: string }[] = [];
        for (let i = 0; i < (obj.prevouts as unknown[]).length; i++) {
            const p = (obj.prevouts as unknown[])[i] as Record<string, unknown>;
            if (!p || typeof p !== 'object') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}] must be an object`);
            }
            if (typeof p.value !== 'number') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].value must be a number`);
            }
            if (typeof p.scriptPubKey !== 'string') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].scriptPubKey must be a hex string`);
            }
            prevouts.push({ value: p.value, scriptPubKey: p.scriptPubKey });
        }

        result.prevouts = prevouts;
    }

    return makeSuccess(result);
}

/**
 * Validate raw hex input (without fixture wrapper).
 */
export function validateRawHex(hex: string): ChainLensResult<string> {
    const cleaned = hex.replace(/\s+/g, '');
    if (cleaned.length === 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'Hex string is empty');
    }
    if (cleaned.length % 2 !== 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'Hex string has odd length');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
        return makeError(ErrorCodes.INVALID_HEX, 'Hex string contains non-hex characters');
    }
    return makeSuccess(cleaned);
}
