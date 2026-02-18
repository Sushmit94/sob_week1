# Chain Lens — Demo

## Transaction Analysis

### P2PK Legacy (Satoshi → Hal Finney)

```bash
bash cli.sh fixtures/transactions/p2pk_legacy.json
```

Expected TXID: `f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16`

This is the first Bitcoin transaction (block 170), where Satoshi sent 10 BTC to Hal Finney using P2PK.

### P2WPKH SegWit Transaction

```bash
bash cli.sh fixtures/transactions/p2wpkh_segwit.json
```

Features demonstrated:
- Native SegWit (P2WPKH) outputs
- SegWit weight savings
- RBF signaling
- Fee rate calculation

## Web UI

```bash
bash web.sh
```

Open http://127.0.0.1:3000 and paste any fixture JSON to see:
- Transaction overview with stats
- Fee slice diagram
- SegWit savings visualization
- Input/output details with script type labels
- RBF explanation
- Timelock interpretation
- Expandable raw JSON

## Block Mode

```bash
bash cli.sh --block blk.dat rev.dat xor.dat
```

Output includes block hash, merkle validation, coinbase BIP34 height, transaction list, script type summary, total fees, and average fee rate.
