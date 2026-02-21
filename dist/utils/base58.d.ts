/**
 * Base58 and Base58Check encoding/decoding.
 * Used for P2PKH and P2SH addresses.
 * No external libraries.
 */
export declare function base58Encode(buffer: Buffer): string;
export declare function base58Decode(str: string): Buffer;
export declare function base58CheckEncode(version: number, payload: Buffer): string;
export declare function base58CheckDecode(address: string): {
    version: number;
    payload: Buffer;
};
//# sourceMappingURL=base58.d.ts.map