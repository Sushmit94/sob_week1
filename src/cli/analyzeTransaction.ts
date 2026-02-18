/**
 * Central transaction analysis function.
 * This is the single shared function used by CLI, API, and Web.
 * Takes a parsed transaction and optional prevout info, returns full analysis.
 */

import { ParsedTransaction } from '../core/bitcoin/txParser';
import { computeTxid } from '../core/bitcoin/txid';
import { calculateWeight } from '../core/bitcoin/weight';
import { computeWtxid } from '../core/segwit/wtxid';
import { calculateSegwitSavings } from '../core/segwit/segwitSavings';
import { parseWitnessStacks } from '../core/segwit/witnessParser';
import { interpretAbsoluteTimelock } from '../core/timelock/absolute';
import { interpretRelativeTimelock } from '../core/timelock/relative';
import { detectRbf } from '../core/timelock/rbf';
import { calculateFee, FeeResult } from '../core/accounting/fee';
import { checkAllDust } from '../core/accounting/dust';
import { generateWarnings } from '../core/accounting/warnings';
import { classifyOutputScript, classifyInputScript } from '../core/scripts/scriptClassifier';
import { deriveAddress } from '../core/scripts/address';
import { disassembleToAsm } from '../core/scripts/scriptDisassembler';
import { parseOpReturn } from '../core/scripts/opReturn';
import { hexToBuffer } from '../utils/hex';

export interface AnalysisResult {
    txid: string;
    wtxid: string;
    version: number;
    size: number;
    vsize: number;
    weight: number;
    locktime: any;
    is_segwit: boolean;
    inputs: any[];
    outputs: any[];
    fee?: any;
    segwit_savings?: any;
    rbf: any;
    timelocks: {
        absolute: any;
        relative: any[];
    };
    witness_stacks?: any[];
    warnings: any[];
}

export function analyzeTransaction(
    tx: ParsedTransaction,
    prevouts?: { value: number; scriptPubKey: string }[],
): AnalysisResult {
    const txid = computeTxid(tx);
    const wtxid = computeWtxid(tx);
    const weightInfo = calculateWeight(tx);

    // Process inputs
    const inputs = tx.inputs.map((input, idx) => {
        const witnessStack = input.witness.length > 0 ? input.witness[0] : [];
        const prevoutScript = prevouts && prevouts[idx]
            ? hexToBuffer(prevouts[idx].scriptPubKey)
            : undefined;

        const inputType = classifyInputScript(
            input.scriptSigBytes,
            witnessStack,
            prevoutScript,
        );

        const scriptSigAsm = input.scriptSigBytes.length > 0
            ? disassembleToAsm(input.scriptSigBytes)
            : '';

        const result: any = {
            index: idx,
            txid: input.txid,
            vout: input.vout,
            script_sig: {
                hex: input.scriptSig,
                asm: scriptSigAsm,
            },
            sequence: input.sequence,
            sequence_hex: '0x' + input.sequence.toString(16).padStart(8, '0'),
            type: inputType,
        };

        if (witnessStack.length > 0) {
            result.witness = witnessStack;
        }

        if (prevouts && prevouts[idx]) {
            result.prevout = {
                value: prevouts[idx].value,
                scriptPubKey: prevouts[idx].scriptPubKey,
            };
        }

        return result;
    });

    // Process outputs
    const outputs = tx.outputs.map((output, idx) => {
        const scriptType = classifyOutputScript(output.scriptPubKeyBytes);
        const addressResult = deriveAddress(output.scriptPubKeyBytes);
        const scriptAsm = disassembleToAsm(output.scriptPubKeyBytes);

        const result: any = {
            index: idx,
            value: output.value,
            value_btc: (output.value / 1e8).toFixed(8),
            script_pub_key: {
                hex: output.scriptPubKey,
                asm: scriptAsm,
                type: scriptType,
            },
            address: addressResult.address,
        };

        // Parse OP_RETURN data
        if (scriptType === 'op_return') {
            const opReturnData = parseOpReturn(output.scriptPubKeyBytes);
            if (opReturnData) {
                result.op_return = opReturnData;
            }
        }

        return result;
    });

    // Fee calculation
    let feeResult: FeeResult | null = null;
    let fee: any = undefined;
    if (prevouts) {
        const prevoutValues = prevouts.map((p) => p.value);
        feeResult = calculateFee(tx, prevoutValues);
        if (feeResult) {
            fee = {
                total: feeResult.fee,
                total_btc: (feeResult.fee / 1e8).toFixed(8),
                rate: feeResult.feeRate,
                rate_unit: 'sat/vB',
            };
        }
    }

    // SegWit savings
    const segwitSavings = calculateSegwitSavings(tx);

    // RBF
    const rbf = detectRbf(tx);

    // Timelocks
    const absoluteTimelock = interpretAbsoluteTimelock(tx.locktime);
    const relativeTimelocks = tx.inputs.map((input, idx) => ({
        input_index: idx,
        ...interpretRelativeTimelock(input.sequence),
    }));

    // Witness stacks
    const witnessStacks = tx.isSegwit ? parseWitnessStacks(tx) : undefined;

    // Warnings
    const warnings = generateWarnings(tx, feeResult);

    // Dust checks
    const dustChecks = checkAllDust(tx.outputs);

    return {
        txid,
        wtxid,
        version: tx.version,
        size: tx.size,
        vsize: weightInfo.vbytes,
        weight: weightInfo.weight,
        locktime: absoluteTimelock,
        is_segwit: tx.isSegwit,
        inputs,
        outputs,
        fee,
        segwit_savings: segwitSavings,
        rbf: {
            signaling: rbf.signaling,
            signaling_inputs: rbf.signalingInputs,
            description: rbf.description,
        },
        timelocks: {
            absolute: absoluteTimelock,
            relative: relativeTimelocks,
        },
        witness_stacks: witnessStacks?.map((ws) => ({
            input_index: ws.inputIndex,
            items: ws.items,
            total_bytes: ws.totalBytes,
        })),
        warnings: warnings.map((w) => ({
            code: w.code,
            message: w.message,
            severity: w.severity,
        })),
    };
}
