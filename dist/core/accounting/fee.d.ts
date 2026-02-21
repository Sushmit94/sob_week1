/**
 * Fee calculation.
 * Fee = sum(input values from prevouts) - sum(output values)
 * Fee rate = fee / vbytes
 */
import { ParsedTransaction } from '../bitcoin/txParser';
export interface FeeResult {
    inputTotal: number;
    outputTotal: number;
    fee: number;
    feeRate: string;
    weight: number;
    vbytes: number;
}
/**
 * Calculate fee given a transaction and prevout values.
 * If prevout values not available, returns null.
 */
export declare function calculateFee(tx: ParsedTransaction, prevoutValues?: number[]): FeeResult | null;
//# sourceMappingURL=fee.d.ts.map