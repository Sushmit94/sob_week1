"use strict";
/**
 * Central transaction analysis function.
 * This is the single shared function used by CLI, API, and Web.
 * Takes a parsed transaction and optional prevout info, returns full analysis.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeTransaction = analyzeTransaction;
const txid_1 = require("../core/bitcoin/txid");
const weight_1 = require("../core/bitcoin/weight");
const wtxid_1 = require("../core/segwit/wtxid");
const segwitSavings_1 = require("../core/segwit/segwitSavings");
const absolute_1 = require("../core/timelock/absolute");
const relative_1 = require("../core/timelock/relative");
const rbf_1 = require("../core/timelock/rbf");
const fee_1 = require("../core/accounting/fee");
const warnings_1 = require("../core/accounting/warnings");
const scriptClassifier_1 = require("../core/scripts/scriptClassifier");
const address_1 = require("../core/scripts/address");
const scriptDisassembler_1 = require("../core/scripts/scriptDisassembler");
const opReturn_1 = require("../core/scripts/opReturn");
const hex_1 = require("../utils/hex");
function analyzeTransaction(tx, prevouts) {
    const txid = (0, txid_1.computeTxid)(tx);
    const wtxid = tx.isSegwit ? (0, wtxid_1.computeWtxid)(tx) : null;
    const weightInfo = (0, weight_1.calculateWeight)(tx);
    // Map inputs to prevouts by (txid, vout)
    const matchedPrevouts = tx.inputs.map((input) => {
        if (!prevouts)
            return undefined;
        return prevouts.find(p => p.txid === input.txid && p.vout === input.vout);
    });
    // Calculate totals
    let totalInputSats = 0;
    let allInputsHavePrevouts = true;
    for (const p of matchedPrevouts) {
        if (p) {
            totalInputSats += p.value_sats;
        }
        else {
            allInputsHavePrevouts = false;
        }
    }
    let totalOutputSats = 0;
    for (const output of tx.outputs) {
        totalOutputSats += output.value;
    }
    // Fee calculation
    let feeSats = null;
    let feeRate = null;
    let feeResult = (0, fee_1.calculateFee)(tx, allInputsHavePrevouts && prevouts ? matchedPrevouts.map(p => p.value_sats) : undefined);
    if (feeResult) {
        feeSats = feeResult.fee;
        feeRate = Number(feeResult.feeRate);
    }
    // Process inputs (vin)
    const vin = tx.inputs.map((input, idx) => {
        const witnessStack = input.witness.length > 0 ? input.witness[0] : [];
        const prevout = matchedPrevouts[idx];
        const prevoutScript = prevout
            ? (0, hex_1.hexToBuffer)(prevout.script_pubkey_hex)
            : undefined;
        const inputType = (0, scriptClassifier_1.classifyInputScript)(input.scriptSigBytes, witnessStack, prevoutScript);
        const scriptSigAsm = input.scriptSigBytes.length > 0
            ? (0, scriptDisassembler_1.disassembleToAsm)(input.scriptSigBytes)
            : '';
        // Address derivation for inputs
        let address = null;
        if (prevoutScript) {
            const addrRes = (0, address_1.deriveAddress)(prevoutScript);
            address = addrRes.address;
        }
        const relativeTimelock = (0, relative_1.interpretRelativeTimelock)(input.sequence);
        const result = {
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
        }
        else {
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
                        const wsBuf = (0, hex_1.hexToBuffer)(witnessScriptHex);
                        result.witness_script_asm = (0, scriptDisassembler_1.disassembleToAsm)(wsBuf);
                    }
                    catch (e) {
                        // ignore if invalid hex
                    }
                }
            }
        }
        return result;
    });
    // Process outputs (vout)
    const vout = tx.outputs.map((output, idx) => {
        const scriptType = (0, scriptClassifier_1.classifyOutputScript)(output.scriptPubKeyBytes);
        const addressResult = (0, address_1.deriveAddress)(output.scriptPubKeyBytes);
        const scriptAsm = (0, scriptDisassembler_1.disassembleToAsm)(output.scriptPubKeyBytes);
        const result = {
            n: idx,
            value_sats: output.value,
            script_pubkey_hex: output.scriptPubKey,
            script_asm: scriptAsm,
            script_type: scriptType,
            address: addressResult.address,
        };
        // Parse OP_RETURN data
        if (scriptType === 'op_return') {
            const opReturnData = (0, opReturn_1.parseOpReturn)(output.scriptPubKeyBytes);
            if (opReturnData) {
                result.op_return_data_hex = opReturnData.raw;
                result.op_return_data_utf8 = opReturnData.utf8;
                result.op_return_protocol = opReturnData.protocol;
            }
        }
        return result;
    });
    // SegWit savings
    const segwitSavingsRaw = (0, segwitSavings_1.calculateSegwitSavings)(tx);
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
    const rbf = (0, rbf_1.detectRbf)(tx);
    // Timelocks
    const absoluteTimelock = (0, absolute_1.interpretAbsoluteTimelock)(tx.locktime);
    // Warnings
    const warnings = (0, warnings_1.generateWarnings)(tx, feeResult);
    // Map internal warnings to spec codes.
    const finalWarnings = warnings.map(w => ({ code: w.code }));
    if (rbf.signaling && !finalWarnings.some(w => w.code === 'RBF_SIGNALING')) {
        finalWarnings.push({ code: 'RBF_SIGNALING' });
    }
    // Check for DUST_OUTPUT explicitly if not present
    const hasDust = tx.outputs.some(o => {
        const type = (0, scriptClassifier_1.classifyOutputScript)(o.scriptPubKeyBytes);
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
//# sourceMappingURL=analyzeTransaction.js.map