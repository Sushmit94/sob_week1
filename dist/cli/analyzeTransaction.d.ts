/**
 * Central transaction analysis function.
 * This is the single shared function used by CLI, API, and Web.
 * Takes a parsed transaction and optional prevout info, returns full analysis.
 */
import { ParsedTransaction } from '../core/bitcoin/txParser';
export interface AnalysisResult {
    ok: boolean;
    network: string;
    segwit: boolean;
    txid: string;
    wtxid: string | null;
    version: number;
    locktime: number;
    size_bytes: number;
    weight: number;
    vbytes: number;
    total_input_sats: number | null;
    total_output_sats: number;
    fee_sats: number | null;
    fee_rate_sat_vb: number | null;
    rbf_signaling: boolean;
    locktime_type: string;
    locktime_value: number;
    segwit_savings: {
        witness_bytes: number;
        non_witness_bytes: number;
        total_bytes: number;
        weight_actual: number;
        weight_if_legacy: number;
        savings_pct: number;
    } | null;
    vin: any[];
    vout: any[];
    warnings: {
        code: string;
    }[];
    error?: {
        code: string;
        message: string;
    };
}
export declare function analyzeTransaction(tx: ParsedTransaction, prevouts?: {
    txid: string;
    vout: number;
    value_sats: number;
    script_pubkey_hex: string;
}[]): AnalysisResult;
//# sourceMappingURL=analyzeTransaction.d.ts.map