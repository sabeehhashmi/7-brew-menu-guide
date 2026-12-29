/**
 * BrewIndex Side-by-Side Price Comparison Tool
 * Mounts on any container with [data-price-compare].
 */
(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initPriceCompare(root) {
    const catASelect = root.querySelector('[data-compare-a]');
    const catBSelect = root.querySelector('[data-compare-b]');
    const outputEl = root.querySelector('[data-compare-output]');
    if (!catASelect || !catBSelect || !outputEl || !window.BrewData) return;

    try {
      const prices = await window.BrewData.fetchJson('prices.json');
      const keys = Object.keys(prices.categories).filter((k) => prices.categories[k].sizes.Small);

      const optionsHtml = keys.map((k) =>
        '<option value="' + escapeHtml(k) + '">' + escapeHtml(prices.categories[k].label) + '</option>'
      ).join('');

      catASelect.innerHTML = optionsHtml;
      catBSelect.innerHTML = optionsHtml;
      catASelect.value = '7-originals';
      catBSelect.value = '7-energy';

      const ozMap = { Small: 16, Medium: 24, Large: 32 };

      function render() {
        const a = prices.categories[catASelect.value];
        const b = prices.categories[catBSelect.value];
        if (!a || !b) return;

        const rows = ['Small', 'Medium', 'Large'].map((sz) => {
          const pa = a.sizes[sz];
          const pb = b.sizes[sz];
          const diff = pa.typical - pb.typical;
          const oz = ozMap[sz];
          const diffLabel = Math.abs(diff) < 0.01
            ? 'Same Est. Price'
            : (diff > 0
                ? 'Option A is +' + window.BrewData.formatMoney(diff) + ' higher'
                : 'Option B is +' + window.BrewData.formatMoney(Math.abs(diff)) + ' higher');

          return (
            '<tr>' +
              '<td><strong>' + sz + ' (' + oz + ' oz)</strong></td>' +
              '<td><strong>' + window.BrewData.formatMoney(pa.typical) + '</strong><br><span style="font-size:0.78rem;color:var(--muted-light);">Range: ' + window.BrewData.formatMoney(pa.min) + ' - ' + window.BrewData.formatMoney(pa.max) + ' &middot; ' + window.BrewData.formatMoney(pa.typical / oz) + '/oz</span></td>' +
              '<td><strong>' + window.BrewData.formatMoney(pb.typical) + '</strong><br><span style="font-size:0.78rem;color:var(--muted-light);">Range: ' + window.BrewData.formatMoney(pb.min) + ' - ' + window.BrewData.formatMoney(pb.max) + ' &middot; ' + window.BrewData.formatMoney(pb.typical / oz) + '/oz</span></td>' +
              '<td><span class="badge badge-accent">' + escapeHtml(diffLabel) + '</span></td>' +
            '</tr>'
          );
        }).join('');

        outputEl.innerHTML =
          '<div class="table-wrap">' +
            '<table>' +
              '<thead><tr>' +
                '<th>Size</th>' +
                '<th>Option A: ' + escapeHtml(a.label) + ' (Est.)</th>' +
                '<th>Option B: ' + escapeHtml(b.label) + ' (Est.)</th>' +
                '<th>Estimated Difference</th>' +
              '</tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
          '<p style="font-size:0.82rem;margin-top:0.85rem;margin-bottom:0;"><strong>Value Tip:</strong> Upgrading from Small (16 oz) to Large (32 oz) typically doubles cup volume for roughly $1.50-$1.80 more, lowering your estimated cost per ounce. ' + escapeHtml(prices.pricingDisclaimer) + '</p>';
      }

      catASelect.addEventListener('change', render);
      catBSelect.addEventListener('change', render);
      render();
    } catch (err) {
      outputEl.innerHTML = '<p>Unable to load price comparison tool.</p>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-price-compare]').forEach(initPriceCompare);
  });
})();
