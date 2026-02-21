"use strict";
/**
 * Fee calculation.
 * Fee = sum(input values from prevouts) - sum(output values)
 * Fee rate = fee / vbytes
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateFee = calculateFee;
const weight_1 = require("../bitcoin/weight");
/**
 * Calculate fee given a transaction and prevout values.
 * If prevout values not available, returns null.
 */
function calculateFee(tx, prevoutValues) {
    if (!prevoutValues || prevoutValues.length !== tx.inputs.length) {
        return null;
    }
    const inputTotal = prevoutValues.reduce((sum, v) => sum + v, 0);
    const outputTotal = tx.outputs.reduce((sum, o) => sum + o.value, 0);
    const fee = inputTotal - outputTotal;
    const weightInfo = (0, weight_1.calculateWeight)(tx);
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
//# sourceMappingURL=fee.js.map