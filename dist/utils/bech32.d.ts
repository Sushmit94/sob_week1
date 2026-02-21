/**
 * Bech32 and Bech32m encoding/decoding (BIP173, BIP350).
 * Used for P2WPKH, P2WSH (bech32), and P2TR (bech32m) addresses.
 * No external libraries.
 */
export declare enum Bech32Encoding {
    BECH32 = "bech32",
    BECH32M = "bech32m"
}
export declare function bech32Encode(hrp: string, data: number[], encoding: Bech32Encoding): string;
export declare function bech32Decode(str: string): {
    hrp: string;
    data: number[];
    encoding: Bech32Encoding;
} | null;
/**
 * Convert between 5-bit and 8-bit groups (BIP173).
 */
export declare function convertBits(data: number[], fromBits: number, toBits: number, pad: boolean): number[] | null;
/**
 * Encode a SegWit address.
 * witnessVersion: 0 for P2WPKH/P2WSH (bech32), 1 for P2TR (bech32m)
 */
export declare function encodeSegwitAddress(hrp: string, witnessVersion: number, witnessProgram: Buffer): string;
/**
 * Decode a SegWit address.
 */
export declare function decodeSegwitAddress(hrp: string, addr: string): {
    version: number;
    program: Buffer;
} | null;
//# sourceMappingURL=bech32.d.ts.map