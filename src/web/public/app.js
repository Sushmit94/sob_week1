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
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function formatSats(sats) {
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
    function renderTxResult(data) {
        showResults(true);

        // Overview cards
        const grid = document.getElementById('overview-grid');
        grid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">TXID</div>
        <div class="stat-value accent-orange" style="font-size:0.7rem; word-break:break-all">${esc(data.txid)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Size</div>
        <div class="stat-value accent-blue">${data.size} bytes</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Weight</div>
        <div class="stat-value accent-purple">${Number(data.weight).toLocaleString()} WU</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Virtual Size</div>
        <div class="stat-value accent-cyan">${data.vsize} vB</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Inputs</div>
        <div class="stat-value">${data.inputs.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Outputs</div>
        <div class="stat-value">${data.outputs.length}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Version</div>
        <div class="stat-value">${data.version}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">SegWit</div>
        <div class="stat-value ${data.is_segwit ? 'accent-green' : ''}">${data.is_segwit ? 'Yes ✓' : 'No'}</div>
      </div>
    `;

        // Fee section
        const feeSection = document.getElementById('fee-section');
        const feeContent = document.getElementById('fee-content');
        if (data.fee) {
            feeSection.classList.remove('hidden');
            const total = data.fee.total;
            const inputTotal = data.inputs.reduce((s, i) => s + (i.prevout ? i.prevout.value : 0), 0);
            const outputTotal = data.outputs.reduce((s, o) => s + o.value, 0);

            const inputPct = inputTotal > 0 ? ((outputTotal / inputTotal) * 100) : 0;
            const feePct = inputTotal > 0 ? ((total / inputTotal) * 100) : 0;

            feeContent.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
          <span style="color:var(--text-secondary);">Fee: <strong style="color:var(--accent-orange);font-family:var(--font-mono)">${formatSats(total)}</strong> (${data.fee.total_btc} BTC)</span>
          <span style="color:var(--text-secondary);">Rate: <strong style="color:var(--accent-orange);font-family:var(--font-mono)">${data.fee.rate} ${data.fee.rate_unit}</strong></span>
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
        inputsList.innerHTML = data.inputs.map(inp => `
      <div class="io-item">
        <div class="io-header">
          <span class="io-index">Input #${inp.index}</span>
          <span class="io-type ${getTypeClass(inp.type)}">${esc(inp.type)}</span>
        </div>
        <div class="io-detail"><strong>Prev TXID:</strong> <span class="mono">${esc(inp.txid)}</span></div>
        <div class="io-detail"><strong>Vout:</strong> ${inp.vout}</div>
        ${inp.prevout ? `<div class="io-detail"><strong>Value:</strong> ${formatSats(inp.prevout.value)}</div>` : ''}
        <div class="io-detail"><strong>Sequence:</strong> <span class="mono">${esc(inp.sequence_hex)}</span></div>
        ${inp.script_sig.hex ? `<div class="io-detail"><strong>ScriptSig:</strong> <span class="mono" style="font-size:0.72rem">${esc(inp.script_sig.asm)}</span></div>` : ''}
        ${inp.witness ? `<div class="io-detail"><strong>Witness:</strong> ${inp.witness.length} item(s)</div>` : ''}
      </div>
    `).join('');

        // Outputs
        const outputsList = document.getElementById('outputs-list');
        outputsList.innerHTML = data.outputs.map(out => `
      <div class="io-item">
        <div class="io-header">
          <span class="io-index">Output #${out.index}</span>
          <span class="io-type ${getTypeClass(out.script_pub_key.type)}">${esc(out.script_pub_key.type)}</span>
        </div>
        <div class="io-detail"><strong>Value:</strong> ${formatSats(out.value)} (${out.value_btc} BTC)</div>
        ${out.address ? `<div class="io-detail"><strong>Address:</strong> <span class="mono">${esc(out.address)}</span></div>` : ''}
        <div class="io-detail"><strong>Script:</strong> <span class="mono" style="font-size:0.72rem">${esc(out.script_pub_key.asm)}</span></div>
        ${out.op_return ? `<div class="io-detail"><strong>OP_RETURN:</strong> ${esc(out.op_return.utf8)} <em style="color:var(--text-muted)">(${out.op_return.protocol})</em></div>` : ''}
      </div>
    `).join('');

        // RBF
        const rbfContent = document.getElementById('rbf-content');
        rbfContent.innerHTML = `
      <div class="rbf-badge ${data.rbf.signaling ? 'signaling' : 'not-signaling'}">
        ${data.rbf.signaling ? '🔄 RBF Signaling' : '⛔ Not Signaling RBF'}
      </div>
      <p style="margin-top:8px;color:var(--text-secondary);font-size:0.85rem">${esc(data.rbf.description)}</p>
    `;

        // Timelocks
        const timelockContent = document.getElementById('timelock-content');
        let timelockHtml = `
      <div class="timelock-item">
        <strong>Absolute:</strong> ${esc(data.timelocks.absolute.description)}
      </div>
    `;
        if (data.timelocks.relative && data.timelocks.relative.length > 0) {
            timelockHtml += data.timelocks.relative.map(rt => `
        <div class="timelock-item">
          <strong>Input #${rt.input_index}:</strong> ${esc(rt.description)}
        </div>
      `).join('');
        }
        timelockContent.innerHTML = timelockHtml;

        // Warnings
        const warningsSection = document.getElementById('warnings-section');
        const warningsList = document.getElementById('warnings-list');
        if (data.warnings && data.warnings.length > 0) {
            warningsSection.classList.remove('hidden');
            warningsList.innerHTML = data.warnings.map(w => `
        <div class="warning-item severity-${w.severity}">
          <span class="warning-code">${esc(w.code)}</span>
          <span>${esc(w.message)}</span>
        </div>
      `).join('');
        } else {
            warningsSection.classList.add('hidden');
        }

        // Raw JSON
        document.getElementById('raw-json').textContent = JSON.stringify(data, null, 2);
    }

    // === Render Block Result ===
    function renderBlockResult(data) {
        showResults(false);
        const grid = document.getElementById('block-overview-grid');
        grid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Block Hash</div>
        <div class="stat-value accent-orange" style="font-size:0.6rem;word-break:break-all">${esc(data.block_hash)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Transactions</div>
        <div class="stat-value accent-blue">${data.summary.txCount}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Weight</div>
        <div class="stat-value accent-purple">${Number(data.summary.totalWeight).toLocaleString()} WU</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Fees</div>
        <div class="stat-value accent-green">${formatSats(data.summary.totalFees)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg Fee Rate</div>
        <div class="stat-value accent-orange">${data.summary.averageFeeRate} sat/vB</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">BIP34 Height</div>
        <div class="stat-value accent-cyan">${data.validation.bip34_height !== null ? data.validation.bip34_height : 'N/A'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Merkle Valid</div>
        <div class="stat-value ${data.validation.merkle_valid ? 'accent-green' : 'accent-red'}">${data.validation.merkle_valid ? '✓ Valid' : '✗ Invalid'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Coinbase Valid</div>
        <div class="stat-value ${data.validation.coinbase_valid ? 'accent-green' : 'accent-red'}">${data.validation.coinbase_valid ? '✓ Valid' : '✗ Invalid'}</div>
      </div>
    `;
        document.getElementById('block-raw-json').textContent = JSON.stringify(data, null, 2);
    }
})();
