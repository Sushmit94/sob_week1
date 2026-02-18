/**
 * Fee calculation.
 * Fee = sum(input values from prevouts) - sum(output values)
 * Fee rate = fee / vbytes
 */

import { ParsedTransaction } from '../bitcoin/txParser';
import { calculateWeight } from '../bitcoin/weight';

export interface FeeResult {
    inputTotal: number;
    outputTotal: number;
    fee: number;
    feeRate: string;  // sat/vB, 2 decimal places
    weight: number;
    vbytes: number;
}

/**
 * Calculate fee given a transaction and prevout values.
 * If prevout values not available, returns null.
 */
export function calculateFee(
    tx: ParsedTransaction,
    prevoutValues?: number[]
): FeeResult | null {
    if (!prevoutValues || prevoutValues.length !== tx.inputs.length) {
        return null;
    }

    const inputTotal = prevoutValues.reduce((sum, v) => sum + v, 0);
    const outputTotal = tx.outputs.reduce((sum, o) => sum + o.value, 0);
    const fee = inputTotal - outputTotal;

    const weightInfo = calculateWeight(tx);

    const feeRate = weightInfo.vbytes > 0
        ? (fee / weightInfo.vbytes).toFixed(2)
        : '0.00';

    return {
        inputTotal,
        outputTotal,
        fee,
        feeRate,
        weight: weightInfo.weight,
        vbytes: weightInfo.vbytes,
    };
}
