/**
 * Address derivation from scriptPubKey.
 * Base58Check for P2PKH/P2SH, Bech32 for P2WPKH/P2WSH, Bech32m for P2TR.
 * No external libraries.
 */
import { OutputScriptType } from './scriptClassifier';
export interface AddressResult {
    address: string | null;
    type: OutputScriptType;
}
/**
 * Derive address from a scriptPubKey buffer.
 * Returns null for OP_RETURN and other non-addressable scripts.
 * Defaults to mainnet.
 */
export declare function deriveAddress(scriptPubKey: Buffer, network?: 'mainnet' | 'testnet'): AddressResult;
//# sourceMappingURL=address.d.ts.map