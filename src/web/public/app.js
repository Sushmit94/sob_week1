/**
 * Chain Lens — Client-side JavaScript
 * Handles tab switching, form submission, result rendering.
 * No external dependencies. No external API calls.
 */

(function () {
  'use strict';

  // === DOM References ===
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');
  const loading = document.getElementById('loading');
  const errorDisplay = document.getElementById('error-display');
  const errorMessage = document.getElementById('error-message');
  const results = document.getElementById('results');
  const txResults = document.getElementById('tx-results');
  const blockResults = document.getElementById('block-results');

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('content-' + tab.dataset.tab).classList.add('active');
    });
  });

  // === Utility ===
  function showLoading() {
    loading.classList.remove('hidden');
    errorDisplay.classList.add('hidden');
    results.classList.add('hidden');
  }

  function hideLoading() {
    loading.classList.add('hidden');
  }

  function showError(msg) {
    hideLoading();
    errorDisplay.classList.remove('hidden');
    results.classList.add('hidden');
    errorMessage.textContent = typeof msg === 'string' ? msg : JSON.stringify(msg, null, 2);
  }

  function showResults(isTx) {
    hideLoading();
    errorDisplay.classList.add('hidden');
    results.classList.remove('hidden');
    if (isTx) {
      txResults.classList.remove('hidden');
      blockResults.classList.add('hidden');
    } else {
      txResults.classList.add('hidden');
      blockResults.classList.remove('hidden');
    }
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    const d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
  }

  function formatSats(sats) {
    if (sats === null || sats === undefined) return 'N/A';
    return Number(sats).toLocaleString() + ' sats';
  }

  function getTypeClass(type) {
    const clean = (type || 'unknown').replace(/-/g, '_').replace(/\s/g, '_');
    return 'type-' + clean.split('_')[0];
  }

  // === Analyze Fixture ===
  document.getElementById('analyze-fixture').addEventListener('click', async () => {
    const input = document.getElementById('fixture-input').value.trim();
    if (!input) return showError('Please paste a JSON fixture.');

    let body;
    try {
      body = JSON.parse(input);
    } catch (e) {
      return showError('Invalid JSON: ' + e.message);
    }

    showLoading();
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.ok && data.error) return showError(data.error.code + ': ' + data.error.message);
      renderTxResult(data);
    } catch (e) {
      showError('Request failed: ' + e.message);
    }
  });

  // === Analyze Raw Hex ===
  document.getElementById('analyze-hex').addEventListener('click', async () => {
    const hex = document.getElementById('hex-input').value.trim();
    if (!hex) return showError('Please paste raw transaction hex.');

    const body = { hex };
    const prevoutsInput = document.getElementById('prevouts-input').value.trim();
    if (prevoutsInput) {
      try {
        body.prevouts = JSON.parse(prevoutsInput);
      } catch (e) {
        return showError('Invalid prevouts JSON: ' + e.message);
      }
    }

    showLoading();
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.ok && data.error) return showError(data.error.code + ': ' + data.error.message);
      renderTxResult(data);
    } catch (e) {
      showError('Request failed: ' + e.message);
    }
  });

  // === Analyze Block ===
  document.getElementById('analyze-block').addEventListener('click', async () => {
    const blk = document.getElementById('blk-file').files[0];
    const rev = document.getElementById('rev-file').files[0];
    const xor = document.getElementById('xor-file').files[0];
    if (!blk || !rev || !xor) return showError('Please select all three files (blk.dat, rev.dat, xor.dat).');

    showLoading();
    const formData = new FormData();
    formData.append('blk', blk);
    formData.append('rev', rev);
    formData.append('xor', xor);

    try {
      const res = await fetch('/api/analyze/block', { method: 'POST', body: formData });
      const data = await res.json();
      if (!data.ok && data.error) return showError(data.error.code + ': ' + data.error.message);
      renderBlockResult(data);
    } catch (e) {
      showError('Request failed: ' + e.message);
    }
  });

  // === Render Transaction Result ===
  // API returns: txid, size_bytes, weight, vbytes, version, segwit, vin[], vout[],
  //   fee_sats, fee_rate_sat_vb, total_input_sats, total_output_sats,
  //   rbf_signaling, locktime, locktime_type, locktime_value,
  //   segwit_savings, warnings[]
  function renderTxResult(data) {
    showResults(true);

    const inputs = data.vin || [];
    const outputs = data.vout || [];

    // Overview cards
    const grid = document.getElementById('overview-grid');
    grid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">TXID</div>
        <div class="stat-value accent-orange" style="font-size:0.7rem; word-break:break-all">${esc(data.txid)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Size</div>
        <div class="stat-value accent-blue">${data.size_bytes || data.size || 0} bytes</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Weight</div>
        <div class="stat-value accent-purple">${Number(data.weight || 0).toLocaleString()} WU</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Virtual Size</div>
        <div class="stat-value accent-cyan">${data.vbytes || data.vsize || 0} vB</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Inputs</div>
        <div class="stat-value">${inputs.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Outputs</div>
        <div class="stat-value">${outputs.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Version</div>
        <div class="stat-value">${data.version}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">SegWit</div>
        <div class="stat-value ${data.segwit ? 'accent-green' : ''}">${data.segwit ? 'Yes ✓' : 'No'}</div>
      </div>
    `;

    // Fee section
    const feeSection = document.getElementById('fee-section');
    const feeContent = document.getElementById('fee-content');
    if (data.fee_sats !== null && data.fee_sats !== undefined) {
      feeSection.classList.remove('hidden');
      const total = data.fee_sats;
      const inputTotal = data.total_input_sats || 0;
      const outputTotal = data.total_output_sats || 0;

      const inputPct = inputTotal > 0 ? ((outputTotal / inputTotal) * 100) : 0;
      const feePct = inputTotal > 0 ? ((total / inputTotal) * 100) : 0;
      const feeRate = data.fee_rate_sat_vb !== null ? data.fee_rate_sat_vb : 0;
      const feeBtc = (total / 100000000).toFixed(8);

      feeContent.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
          <span style="color:var(--text-secondary);">Fee: <strong style="color:var(--accent-orange);font-family:var(--font-mono)">${formatSats(total)}</strong> (${feeBtc} BTC)</span>
          <span style="color:var(--text-secondary);">Rate: <strong style="color:var(--accent-orange);font-family:var(--font-mono)">${feeRate} sat/vB</strong></span>
        </div>
        <div class="fee-bar-container">
          <div class="fee-bar">
            <div class="fee-bar-segment fee-bar-outputs" style="flex:${inputPct.toFixed(1)}">${inputPct.toFixed(1)}%</div>
            <div class="fee-bar-segment fee-bar-fee" style="flex:${feePct.toFixed(1)}">${feePct.toFixed(1)}%</div>
          </div>
          <div class="fee-legend">
            <div class="fee-legend-item"><div class="fee-legend-dot" style="background:var(--accent-blue)"></div>Input: ${formatSats(inputTotal)}</div>
            <div class="fee-legend-item"><div class="fee-legend-dot" style="background:var(--accent-green)"></div>Output: ${formatSats(outputTotal)}</div>
            <div class="fee-legend-item"><div class="fee-legend-dot" style="background:var(--accent-orange)"></div>Fee: ${formatSats(total)}</div>
          </div>
        </div>
      `;
    } else {
      feeSection.classList.remove('hidden');
      feeContent.innerHTML = '<p style="color:var(--text-muted)">Fee cannot be calculated without prevout data.</p>';
    }

    // SegWit section
    const segwitSection = document.getElementById('segwit-section');
    const segwitContent = document.getElementById('segwit-content');
    if (data.segwit_savings) {
      segwitSection.classList.remove('hidden');
      const s = data.segwit_savings;
      const totalBytes = s.witness_bytes + s.non_witness_bytes;
      const nonWitPct = totalBytes > 0 ? ((s.non_witness_bytes / totalBytes) * 100) : 0;
      const witPct = totalBytes > 0 ? ((s.witness_bytes / totalBytes) * 100) : 0;

      segwitContent.innerHTML = `
        <div class="segwit-bar-container">
          <div class="segwit-bar">
            <div class="fee-bar-segment segwit-bar-nonwitness" style="flex:${nonWitPct.toFixed(1)}" title="Non-witness">${nonWitPct.toFixed(0)}%</div>
            <div class="fee-bar-segment segwit-bar-witness" style="flex:${witPct.toFixed(1)}" title="Witness">${witPct.toFixed(0)}%</div>
          </div>
          <div class="fee-legend" style="margin-top:8px">
            <div class="fee-legend-item"><div class="fee-legend-dot" style="background:#8b5cf6"></div>Non-witness: ${s.non_witness_bytes} bytes</div>
            <div class="fee-legend-item"><div class="fee-legend-dot" style="background:#06b6d4"></div>Witness: ${s.witness_bytes} bytes</div>
          </div>
        </div>
        <div class="segwit-stats">
          <div class="segwit-stat">Actual weight: <strong>${Number(s.weight_actual).toLocaleString()} WU</strong></div>
          <div class="segwit-stat">Legacy weight: <strong>${Number(s.weight_if_legacy).toLocaleString()} WU</strong></div>
          <div class="segwit-stat">Savings: <strong style="color:var(--accent-green)">${s.savings_pct}%</strong></div>
        </div>
      `;
    } else {
      segwitSection.classList.add('hidden');
    }

    // Inputs
    const inputsList = document.getElementById('inputs-list');
    inputsList.innerHTML = inputs.map((inp, idx) => {
      const inputType = inp.script_type || inp.type || 'unknown';
      const scriptSigHex = inp.script_sig_hex || '';
      const scriptAsm = inp.script_asm || inp.script_sig_asm || '';
      const witnessItems = inp.witness || [];
      const prevValue = inp.prevout ? (inp.prevout.value_sats || inp.prevout.value || 0) : null;
      const seqHex = inp.sequence !== undefined ? '0x' + (inp.sequence >>> 0).toString(16).padStart(8, '0') : '';

      return `
      <div class="io-item">
        <div class="io-header">
          <span class="io-index">Input #${idx}</span>
          <span class="io-type ${getTypeClass(inputType)}">${esc(inputType)}</span>
        </div>
        <div class="io-detail"><strong>Prev TXID:</strong> <span class="mono">${esc(inp.txid)}</span></div>
        <div class="io-detail"><strong>Vout:</strong> ${inp.vout}</div>
        ${prevValue !== null ? `<div class="io-detail"><strong>Value:</strong> ${formatSats(prevValue)}</div>` : ''}
        <div class="io-detail"><strong>Sequence:</strong> <span class="mono">${esc(seqHex)}</span></div>
        ${scriptSigHex ? `<div class="io-detail"><strong>ScriptSig:</strong> <span class="mono" style="font-size:0.72rem">${esc(scriptAsm || scriptSigHex)}</span></div>` : ''}
        ${witnessItems.length > 0 ? `<div class="io-detail"><strong>Witness:</strong> ${witnessItems.length} item(s)</div>` : ''}
      </div>
    `;
    }).join('');

    // Outputs
    const outputsList = document.getElementById('outputs-list');
    outputsList.innerHTML = outputs.map((out, idx) => {
      const scriptType = out.script_type || 'unknown';
      const scriptAsm = out.script_asm || '';
      const valueSats = out.value_sats !== undefined ? out.value_sats : (out.value || 0);
      const valueBtc = (valueSats / 100000000).toFixed(8);

      return `
      <div class="io-item">
        <div class="io-header">
          <span class="io-index">Output #${out.n !== undefined ? out.n : idx}</span>
          <span class="io-type ${getTypeClass(scriptType)}">${esc(scriptType)}</span>
        </div>
        <div class="io-detail"><strong>Value:</strong> ${formatSats(valueSats)} (${valueBtc} BTC)</div>
        ${out.address ? `<div class="io-detail"><strong>Address:</strong> <span class="mono">${esc(out.address)}</span></div>` : ''}
        <div class="io-detail"><strong>Script:</strong> <span class="mono" style="font-size:0.72rem">${esc(scriptAsm)}</span></div>
        ${out.op_return_data_utf8 ? `<div class="io-detail"><strong>OP_RETURN:</strong> ${esc(out.op_return_data_utf8)} <em style="color:var(--text-muted)">(${esc(out.op_return_protocol || '')})</em></div>` : ''}
      </div>
    `;
    }).join('');

    // RBF
    const rbfContent = document.getElementById('rbf-content');
    const rbfSignaling = data.rbf_signaling || false;
    rbfContent.innerHTML = `
      <div class="rbf-badge ${rbfSignaling ? 'signaling' : 'not-signaling'}">
        ${rbfSignaling ? '🔄 RBF Signaling' : '⛔ Not Signaling RBF'}
      </div>
      <p style="margin-top:8px;color:var(--text-secondary);font-size:0.85rem">${rbfSignaling ? 'At least one input has sequence < 0xfffffffe, signaling opt-in RBF.' : 'No inputs signal RBF (all sequences >= 0xfffffffe).'}</p>
    `;

    // Timelocks
    const timelockContent = document.getElementById('timelock-content');
    const locktimeType = data.locktime_type || 'none';
    const locktimeValue = data.locktime_value !== undefined ? data.locktime_value : data.locktime;
    let timelockDesc = 'No absolute timelock set (locktime = 0).';
    if (locktimeType === 'block') {
      timelockDesc = `Block height lock: transaction not valid until block ${locktimeValue}.`;
    } else if (locktimeType === 'time') {
      timelockDesc = `Time lock: transaction not valid until timestamp ${locktimeValue} (${new Date(locktimeValue * 1000).toISOString()}).`;
    }

    let timelockHtml = `
      <div class="timelock-item">
        <strong>Absolute:</strong> ${esc(timelockDesc)}
      </div>
    `;

    // Relative timelocks from inputs
    inputs.forEach((inp, idx) => {
      if (inp.relative_timelock && inp.relative_timelock.enabled) {
        const rt = inp.relative_timelock;
        const rtDesc = rt.type === 'time'
          ? `Time-based: ${rt.value} seconds`
          : `Block-based: ${rt.value} blocks`;
        timelockHtml += `
          <div class="timelock-item">
            <strong>Input #${idx}:</strong> ${esc(rtDesc)}
          </div>
        `;
      }
    });
    timelockContent.innerHTML = timelockHtml;

    // Warnings
    const warningsSection = document.getElementById('warnings-section');
    const warningsList = document.getElementById('warnings-list');
    if (data.warnings && data.warnings.length > 0) {
      warningsSection.classList.remove('hidden');
      warningsList.innerHTML = data.warnings.map(w => `
        <div class="warning-item severity-${w.severity || 'info'}">
          <span class="warning-code">${esc(w.code)}</span>
          <span>${esc(w.message || w.code)}</span>
        </div>
      `).join('');
    } else {
      warningsSection.classList.add('hidden');
    }

    // Raw JSON
    document.getElementById('raw-json').textContent = JSON.stringify(data, null, 2);
  }

  // === Render Block Result ===
  // API returns: block_hash, header, validation, tx_count, transactions[], undo_available
  function renderBlockResult(data) {
    showResults(false);
    const grid = document.getElementById('block-overview-grid');

    const txCount = data.tx_count || (data.transactions ? data.transactions.length : 0);
    const merkleValid = data.validation ? data.validation.merkle_valid : false;
    const coinbaseValid = data.validation ? data.validation.coinbase_valid : false;
    const bip34Height = data.validation ? data.validation.bip34_height : null;

    grid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Block Hash</div>
        <div class="stat-value accent-orange" style="font-size:0.6rem;word-break:break-all">${esc(data.block_hash)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Transactions</div>
        <div class="stat-value accent-blue">${txCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Version</div>
        <div class="stat-value accent-purple">${data.header ? data.header.version : 'N/A'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Timestamp</div>
        <div class="stat-value accent-green">${data.header ? new Date(data.header.timestamp * 1000).toISOString() : 'N/A'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Nonce</div>
        <div class="stat-value accent-orange">${data.header ? data.header.nonce : 'N/A'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">BIP34 Height</div>
        <div class="stat-value accent-cyan">${bip34Height !== null ? bip34Height : 'N/A'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Merkle Valid</div>
        <div class="stat-value ${merkleValid ? 'accent-green' : 'accent-red'}">${merkleValid ? '✓ Valid' : '✗ Invalid'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Coinbase Valid</div>
        <div class="stat-value ${coinbaseValid ? 'accent-green' : 'accent-red'}">${coinbaseValid ? '✓ Valid' : '✗ Invalid'}</div>
      </div>
    `;

    // Transaction list
    if (data.transactions && data.transactions.length > 0) {
      let txListHtml = '<div style="margin-top:16px"><h3 style="color:var(--accent-orange);margin-bottom:8px">Transaction List</h3>';
      data.transactions.forEach(tx => {
        txListHtml += `
          <div class="io-item">
            <div class="io-header">
              <span class="io-index">#${tx.index}</span>
              <span class="io-type ${tx.is_coinbase ? 'type-coinbase' : ''}">${tx.is_coinbase ? 'Coinbase' : 'Regular'}</span>
            </div>
            <div class="io-detail"><strong>TXID:</strong> <span class="mono" style="font-size:0.7rem;word-break:break-all">${esc(tx.txid)}</span></div>
          </div>
        `;
      });
      txListHtml += '</div>';
      grid.insertAdjacentHTML('afterend', txListHtml);
    }

    document.getElementById('block-raw-json').textContent = JSON.stringify(data, null, 2);
  }
})();
