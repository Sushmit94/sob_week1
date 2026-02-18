# Chain Lens

**Protocol-accurate Bitcoin transaction and block analyzer.**

No external Bitcoin parsing libraries. Works fully offline.

## Features

- Full transaction parsing from raw hex (SegWit-aware)
- TXID, WTXID computation (double-SHA256)
- BIP141 weight calculation
- Script disassembly with OP_PUSHDATA1/2/4
- Script classification (P2PKH, P2SH, P2WPKH, P2WSH, P2TR, OP_RETURN)
- Address encoding (Base58Check, Bech32, Bech32m)
- SegWit savings visualization
- RBF detection (BIP125)
- Absolute & relative timelock interpretation (BIP68)
- Fee analysis
- Dust detection
- Block parsing with undo data and XOR decoding
- Merkle root validation
- BIP34 coinbase height decoding
- CLI with JSON output
- Web UI with dark-mode visualization

## Quick Start

```bash
npm install

# CLI — Single transaction
bash cli.sh fixtures/transactions/p2pk_legacy.json

# CLI — Block mode
bash cli.sh --block blk.dat rev.dat xor.dat

# Web UI
bash web.sh
# → http://127.0.0.1:3000
```

## Architecture

```
src/
├── utils/      — hex, hash, base58, bech32
├── core/
│   ├── bitcoin/   — bufferReader, varint, txParser, txid, weight, merkle, blockParser, undoParser
│   ├── scripts/   — opcodeTable, scriptDisassembler, scriptClassifier, address, opReturn
│   ├── segwit/    — witnessParser, segwitSavings, wtxid
│   ├── timelock/  — absolute, relative, rbf
│   ├── accounting/ — fee, dust, warnings
│   └── validation/ — error, fixtureValidator, blockValidator
├── cli/        — index, transactionMode, blockMode, analyzeTransaction
├── api/        — server, routes, controllers
└── web/public/ — index.html, styles.css, app.js
```

## License

MIT
