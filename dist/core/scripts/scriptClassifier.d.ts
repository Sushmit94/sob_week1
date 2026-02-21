/**
 * Script type classification.
 *
 * Outputs: p2pkh, p2sh, p2wpkh, p2wsh, p2tr, op_return, p2pk, p2ms, unknown
 * Inputs:  p2pkh, p2sh-p2wpkh, p2sh-p2wsh, p2wpkh, p2wsh, p2tr_keypath, p2tr_scriptpath, unknown
 */
export type OutputScriptType = 'p2pkh' | 'p2sh' | 'p2wpkh' | 'p2wsh' | 'p2tr' | 'op_return' | 'p2pk' | 'p2ms' | 'unknown';
export type InputScriptType = 'p2pkh' | 'p2sh-p2wpkh' | 'p2sh-p2wsh' | 'p2wpkh' | 'p2wsh' | 'p2tr_keypath' | 'p2tr_scriptpath' | 'coinbase' | 'unknown';
/**
 * Classify an output scriptPubKey.
 */
export declare function classifyOutputScript(scriptPubKey: Buffer): OutputScriptType;
/**
 * Classify an input based on scriptSig, witness, and (optionally) the prevout scriptPubKey.
 */
export declare function classifyInputScript(scriptSig: Buffer, witness: string[], prevoutScriptPubKey?: Buffer): InputScriptType;
//# sourceMappingURL=scriptClassifier.d.ts.map