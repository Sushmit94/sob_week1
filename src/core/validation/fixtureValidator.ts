/**
 * Fixture and raw hex validation.
 * Validates the structure of JSON fixtures before parsing.
 */

import { makeError, makeSuccess, ChainLensResult, ErrorCodes } from './error';

export interface TransactionFixture {
    raw_tx: string;
    prevouts?: {
        txid: string;
        vout: number;
        value_sats: number;
        script_pubkey_hex: string;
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

    if (typeof obj.raw_tx !== 'string') {
        return makeError(ErrorCodes.INVALID_FIXTURE, 'Fixture must contain a "raw_tx" string field');
    }

    const rawTx = obj.raw_tx as string;

    // Validate hex
    const cleaned = rawTx.replace(/\s+/g, '');
    if (cleaned.length === 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_tx is empty');
    }
    if (cleaned.length % 2 !== 0) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_tx has odd length');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
        return makeError(ErrorCodes.INVALID_HEX, 'raw_tx contains non-hex characters');
    }

    const result: TransactionFixture = { raw_tx: cleaned };

    // Validate prevouts (optional)
    if (obj.prevouts !== undefined) {
        if (!Array.isArray(obj.prevouts)) {
            return makeError(ErrorCodes.INVALID_FIXTURE, '"prevouts" must be an array');
        }

        const prevouts: { txid: string; vout: number; value_sats: number; script_pubkey_hex: string }[] = [];
        for (let i = 0; i < (obj.prevouts as unknown[]).length; i++) {
            const p = (obj.prevouts as unknown[])[i] as Record<string, unknown>;
            if (!p || typeof p !== 'object') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}] must be an object`);
            }
            if (typeof p.txid !== 'string') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].txid must be a string`);
            }
            if (typeof p.vout !== 'number') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].vout must be a number`);
            }
            if (typeof p.value_sats !== 'number') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].value_sats must be a number`);
            }
            if (typeof p.script_pubkey_hex !== 'string') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}].script_pubkey_hex must be a hex string`);
            }

            // Validate script_pubkey_hex format
            const scriptCleaned = p.script_pubkey_hex.replace(/\s+/g, '');
            if (scriptCleaned.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(scriptCleaned)) {
                return makeError(ErrorCodes.INVALID_HEX, `prevout[${i}].script_pubkey_hex is invalid hex`);
            }

            prevouts.push({
                txid: p.txid,
                vout: p.vout,
                value_sats: p.value_sats,
                script_pubkey_hex: scriptCleaned
            });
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
