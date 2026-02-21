"use strict";
/**
 * Fixture and raw hex validation.
 * Validates the structure of JSON fixtures before parsing.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateFixture = validateFixture;
exports.validateRawHex = validateRawHex;
const error_1 = require("./error");
/**
 * Validate a JSON fixture object.
 */
function validateFixture(data) {
    if (!data || typeof data !== 'object') {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, 'Fixture must be a JSON object');
    }
    const obj = data;
    if (typeof obj.raw_tx !== 'string') {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, 'Fixture must contain a "raw_tx" string field');
    }
    const rawTx = obj.raw_tx;
    // Validate hex
    const cleaned = rawTx.replace(/\s+/g, '');
    if (cleaned.length === 0) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'raw_tx is empty');
    }
    if (cleaned.length % 2 !== 0) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'raw_tx has odd length');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'raw_tx contains non-hex characters');
    }
    const result = { raw_tx: cleaned };
    // Validate prevouts (optional)
    if (obj.prevouts !== undefined) {
        if (!Array.isArray(obj.prevouts)) {
            return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, '"prevouts" must be an array');
        }
        const prevouts = [];
        for (let i = 0; i < obj.prevouts.length; i++) {
            const p = obj.prevouts[i];
            if (!p || typeof p !== 'object') {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `prevout[${i}] must be an object`);
            }
            if (typeof p.txid !== 'string') {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `prevout[${i}].txid must be a string`);
            }
            if (typeof p.vout !== 'number') {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `prevout[${i}].vout must be a number`);
            }
            if (typeof p.value_sats !== 'number') {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `prevout[${i}].value_sats must be a number`);
            }
            if (typeof p.script_pubkey_hex !== 'string') {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_FIXTURE, `prevout[${i}].script_pubkey_hex must be a hex string`);
            }
            // Validate script_pubkey_hex format
            const scriptCleaned = p.script_pubkey_hex.replace(/\s+/g, '');
            if (scriptCleaned.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(scriptCleaned)) {
                return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, `prevout[${i}].script_pubkey_hex is invalid hex`);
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
    return (0, error_1.makeSuccess)(result);
}
/**
 * Validate raw hex input (without fixture wrapper).
 */
function validateRawHex(hex) {
    const cleaned = hex.replace(/\s+/g, '');
    if (cleaned.length === 0) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'Hex string is empty');
    }
    if (cleaned.length % 2 !== 0) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'Hex string has odd length');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
        return (0, error_1.makeError)(error_1.ErrorCodes.INVALID_HEX, 'Hex string contains non-hex characters');
    }
    return (0, error_1.makeSuccess)(cleaned);
}
//# sourceMappingURL=fixtureValidator.js.map