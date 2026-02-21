/**
 * Fixture and raw hex validation.
 * Validates the structure of JSON fixtures before parsing.
 */
import { ChainLensResult } from './error';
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
export declare function validateFixture(data: unknown): ChainLensResult<TransactionFixture>;
/**
 * Validate raw hex input (without fixture wrapper).
 */
export declare function validateRawHex(hex: string): ChainLensResult<string>;
//# sourceMappingURL=fixtureValidator.d.ts.map