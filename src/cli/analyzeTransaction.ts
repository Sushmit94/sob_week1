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
import { interpretAbsoluteTimelock } from '../core/timelock/absolute';
import { interpretRelativeTimelock } from '../core/timelock/relative';
import { detectRbf } from '../core/timelock/rbf';
import { calculateFee } from '../core/accounting/fee';
import { generateWarnings } from '../core/accounting/warnings';
import { classifyOutputScript, classifyInputScript } from '../core/scripts/scriptClassifier';
import { deriveAddress } from '../core/scripts/address';
import { disassembleToAsm } from '../core/scripts/scriptDisassembler';
import { parseOpReturn } from '../core/scripts/opReturn';
import { hexToBuffer } from '../utils/hex';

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
    warnings: { code: string }[];
    error?: { code: string; message: string };
}

export function analyzeTransaction(
    tx: ParsedTransaction,
    prevouts?: { txid: string; vout: number; value_sats: number; script_pubkey_hex: string }[],
): AnalysisResult {
    const txid = computeTxid(tx);
    const wtxid = tx.isSegwit ? computeWtxid(tx) : null;
    const weightInfo = calculateWeight(tx);

    // Map inputs to prevouts by (txid, vout), falling back to index-based matching
    const matchedPrevouts = tx.inputs.map((input, idx) => {
        if (!prevouts) return undefined;
        // First try exact txid+vout match
        const exact = prevouts.find(p => p.txid === input.txid && p.vout === input.vout);
        if (exact) return exact;
        // Fallback: if prevouts have empty/missing txid, match by index
        if (prevouts.length > idx && (!prevouts[idx].txid || prevouts[idx].txid === '')) {
            return prevouts[idx];
        }
        return undefined;
    });

    // Calculate totals
    let totalInputSats = 0;
    let allInputsHavePrevouts = true;
    for (const p of matchedPrevouts) {
        if (p) {
            totalInputSats += p.value_sats;
        } else {
            allInputsHavePrevouts = false;
        }
    }

    let totalOutputSats = 0;
    for (const output of tx.outputs) {
        totalOutputSats += output.value;
    }

    // Fee calculation
    let feeSats: number | null = null;
    let feeRate: number | null = null;
    let feeResult = calculateFee(
        tx,
        allInputsHavePrevouts && prevouts ? matchedPrevouts.map(p => p!.value_sats) : undefined
    );

    if (feeResult) {
        feeSats = feeResult.fee;
        feeRate = Number(feeResult.feeRate);
    }

    // Process inputs (vin)
    const vin = tx.inputs.map((input, idx) => {
        const witnessStack = input.witness.length > 0 ? input.witness[0] : [];
        const prevout = matchedPrevouts[idx];
        const prevoutScript = prevout
            ? hexToBuffer(prevout.script_pubkey_hex)
            : undefined;

        const inputType = classifyInputScript(
            input.scriptSigBytes,
            witnessStack,
            prevoutScript,
        );

        const scriptSigAsm = input.scriptSigBytes.length > 0
            ? disassembleToAsm(input.scriptSigBytes)
            : '';

        // Address derivation for inputs
        let address: string | null = null;
        if (prevoutScript) {
            const addrRes = deriveAddress(prevoutScript);
            address = addrRes.address;
        }

        const relativeTimelock = interpretRelativeTimelock(input.sequence);

        const result: any = {
            txid: input.txid,
            vout: input.vout,
            sequence: input.sequence,
            script_sig_hex: input.scriptSig,
            script_asm: scriptSigAsm,
            witness: witnessStack,
            script_type: inputType,
            address: address,
            prevout: prevout ? {
                value_sats: prevout.value_sats,
                script_pubkey_hex: prevout.script_pubkey_hex
            } : null,
        };

        // Relative timelock: when disabled, omit type and value
        if (relativeTimelock.enabled) {
            result.relative_timelock = {
                enabled: true,
                type: relativeTimelock.type,
                value: relativeTimelock.type === 'time' ? (relativeTimelock.seconds ?? relativeTimelock.value) : relativeTimelock.value,
            };
        } else {
            result.relative_timelock = {
                enabled: false,
            };
        }

        // Witness script asm for p2wsh/p2sh-p2wsh
        if (inputType === 'p2wsh' || inputType === 'p2sh-p2wsh') {
            if (witnessStack.length > 0) {
                const witnessScriptHex = witnessStack[witnessStack.length - 1];
                if (witnessScriptHex) {
                    try {
                        const wsBuf = hexToBuffer(witnessScriptHex);
                        result.witness_script_asm = disassembleToAsm(wsBuf);
                    } catch (e) {
                        // ignore if invalid hex
                    }
                }
            }
        }

        return result;
    });

    // Process outputs (vout)
    const vout = tx.outputs.map((output, idx) => {
        const scriptType = classifyOutputScript(output.scriptPubKeyBytes);
        const addressResult = deriveAddress(output.scriptPubKeyBytes);
        const scriptAsm = disassembleToAsm(output.scriptPubKeyBytes);

        const result: any = {
            n: idx,
            value_sats: output.value,
            script_pubkey_hex: output.scriptPubKey,
            script_asm: scriptAsm,
            script_type: scriptType,
            address: addressResult.address,
        };

        // Parse OP_RETURN data
        if (scriptType === 'op_return') {
            const opReturnData = parseOpReturn(output.scriptPubKeyBytes);
            if (opReturnData) {
                result.op_return_data_hex = opReturnData.raw;
                result.op_return_data_utf8 = opReturnData.utf8;
                result.op_return_protocol = opReturnData.protocol;
            }
        }

        return result;
    });

    // SegWit savings
    const segwitSavingsRaw = calculateSegwitSavings(tx);
    let segwitSavings = null;
    if (tx.isSegwit && segwitSavingsRaw) {
        segwitSavings = {
            witness_bytes: segwitSavingsRaw.witness_bytes,
            non_witness_bytes: segwitSavingsRaw.non_witness_bytes,
            total_bytes: tx.size,
            weight_actual: segwitSavingsRaw.weight_actual,
            weight_if_legacy: segwitSavingsRaw.weight_if_legacy,
            savings_pct: segwitSavingsRaw.savings_pct,
        };
    }

    // RBF
    const rbf = detectRbf(tx);

    // Timelocks
    const absoluteTimelock = interpretAbsoluteTimelock(tx.locktime);

    // Warnings
    const warnings = generateWarnings(tx, feeResult);

    // Map internal warnings to spec codes.
    const finalWarnings: { code: string }[] = warnings.map(w => ({ code: w.code }));
    if (rbf.signaling && !finalWarnings.some(w => w.code === 'RBF_SIGNALING')) {
        finalWarnings.push({ code: 'RBF_SIGNALING' });
    }
    // Check for DUST_OUTPUT explicitly if not present
    const hasDust = tx.outputs.some(o => {
        const type = classifyOutputScript(o.scriptPubKeyBytes);
        return type !== 'op_return' && o.value < 546;
    });
    if (hasDust && !finalWarnings.some(w => w.code === 'DUST_OUTPUT')) {
        finalWarnings.push({ code: 'DUST_OUTPUT' });
    }

    // Check for UNKNOWN_OUTPUT_SCRIPT
    const hasUnknown = vout.some(o => o.script_type === 'unknown');
    if (hasUnknown && !finalWarnings.some(w => w.code === 'UNKNOWN_OUTPUT_SCRIPT')) {
        finalWarnings.push({ code: 'UNKNOWN_OUTPUT_SCRIPT' });
    }

    return {
        ok: true,
        network: "mainnet", // Hardcoded as per spec assumptions for Week 1
        segwit: tx.isSegwit,
        txid,
        wtxid: wtxid, // null if non-segwit
        version: tx.version,
        locktime: tx.locktime,
        size_bytes: tx.size,
        weight: weightInfo.weight,
        vbytes: weightInfo.vbytes,
        total_input_sats: allInputsHavePrevouts ? totalInputSats : null,
        total_output_sats: totalOutputSats,
        fee_sats: feeSats,
        fee_rate_sat_vb: feeRate !== null ? Number(feeRate.toFixed(2)) : null,
        rbf_signaling: rbf.signaling,
        locktime_type: absoluteTimelock.type,
        locktime_value: absoluteTimelock.value,
        segwit_savings: segwitSavings,
        vin,
        vout,
        warnings: finalWarnings
    };
}
