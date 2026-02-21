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
 * Accepts flexible field names for broader compatibility:
 *   - raw_tx or raw_hex
 *   - prevout.value_sats or prevout.value
 *   - prevout.script_pubkey_hex or prevout.scriptPubKey
 *   - prevout.txid and prevout.vout are optional (not all sources include them)
 */
export function validateFixture(data: unknown): ChainLensResult<TransactionFixture> {
    if (!data || typeof data !== 'object') {
        return makeError(ErrorCodes.INVALID_FIXTURE, 'Fixture must be a JSON object');
    }

    const obj = data as Record<string, unknown>;

    // Accept raw_hex as alias for raw_tx
    const rawTxField = (obj.raw_tx ?? obj.raw_hex) as string | undefined;
    if (typeof rawTxField !== 'string') {
        return makeError(ErrorCodes.INVALID_FIXTURE, 'Fixture must contain a "raw_tx" (or "raw_hex") string field');
    }

    // Validate hex
    const cleaned = rawTxField.replace(/\s+/g, '');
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

            // Accept flexible field names
            const txid = (p.txid ?? p.txId ?? '') as string;
            const vout = (p.vout ?? p.index ?? 0) as number;
            const valueSats = (p.value_sats ?? p.value ?? p.amount) as number | undefined;
            const scriptHex = (p.script_pubkey_hex ?? p.scriptPubKey ?? p.script_pub_key ?? p.scriptpubkey) as string | undefined;

            if (valueSats === undefined || typeof valueSats !== 'number') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}] must have a numeric value (value_sats or value)`);
            }
            if (scriptHex === undefined || typeof scriptHex !== 'string') {
                return makeError(ErrorCodes.INVALID_FIXTURE, `prevout[${i}] must have a script hex string (script_pubkey_hex or scriptPubKey)`);
            }

            // Validate script_pubkey_hex format
            const scriptCleaned = scriptHex.replace(/\s+/g, '');
            if (scriptCleaned.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(scriptCleaned)) {
                return makeError(ErrorCodes.INVALID_HEX, `prevout[${i}].script_pubkey_hex is invalid hex`);
            }

            prevouts.push({
                txid: typeof txid === 'string' ? txid : '',
                vout: typeof vout === 'number' ? vout : 0,
                value_sats: valueSats,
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
