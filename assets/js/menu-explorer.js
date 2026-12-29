/**
 * BrewIndex Interactive Menu Explorer & Filter Engine
 * Supports category pill tabs, live filtering, and optional initial pagination (data-limit).
 */
(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initExplorer(root) {
    const presetCategory = root.getAttribute('data-category') || 'all';
    const presetSecretOnly = root.getAttribute('data-secret-only') === 'true';
    const initialLimit = Number(root.getAttribute('data-limit') || 0);
    let expanded = false;
    let activeTabCategory = presetCategory;

    const gridEl = root.querySelector('[data-menu-grid]');
    const countEl = root.querySelector('[data-menu-count]');
    const moreWrap = root.querySelector('[data-menu-more-wrap]');
    const tabBtns = root.querySelectorAll('[data-cat-tab]');
    const searchInput = root.querySelector('[data-filter-search]');
    const catSelect = root.querySelector('[data-filter-category]');
    const tempSelect = root.querySelector('[data-filter-temp]');
    const flavorSelect = root.querySelector('[data-filter-flavor]');
    const calSelect = root.querySelector('[data-filter-calories]');
    const cafSelect = root.querySelector('[data-filter-caffeine]');
    const sfCheck = root.querySelector('[data-filter-sf]');
    const resetBtn = root.querySelector('[data-filter-reset]');

    if (!gridEl || !window.BrewData) return;

    try {
      const data = await window.BrewData.loadAll();
      const drinks = data.drinks.drinks;
      const categories = data.categories.categories;
      const prices = data.prices;
      const nutrition = data.nutrition;

      if (catSelect && catSelect.options.length <= 1) {
        categories.forEach((c) => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = c.name;
          if (c.id === presetCategory) opt.selected = true;
          catSelect.appendChild(opt);
        });
      }

      if (flavorSelect && flavorSelect.options.length <= 1) {
        const flavorSet = new Set();
        drinks.forEach((d) => (d.flavors || []).forEach((f) => flavorSet.add(f)));
        Array.from(flavorSet).sort().forEach((f) => {
          const opt = document.createElement('option');
          opt.value = f;
          opt.textContent = f;
          flavorSelect.appendChild(opt);
        });
      }

      function render() {
        const q = (searchInput?.value || '').trim().toLowerCase();
        const selectedCat = catSelect ? catSelect.value : activeTabCategory;
        const selectedTemp = tempSelect ? tempSelect.value : 'all';
        const selectedFlavor = flavorSelect ? flavorSelect.value : 'all';
        const maxCal = calSelect ? Number(calSelect.value) : 0;
        const maxCaf = cafSelect ? Number(cafSelect.value) : -1;
        const sfOnly = sfCheck ? sfCheck.checked : false;
        const tabSecret = activeTabCategory === 'secret';

        const filtered = drinks.filter((d) => {
          if ((presetSecretOnly || tabSecret) && !d.isSecretMenu) return false;
          if (!tabSecret && selectedCat !== 'all') {
            const allowed = selectedCat.split(',');
            if (!allowed.includes(d.category) && !allowed.includes(d.subCategory)) return false;
          }
          if (selectedTemp !== 'all' && !(d.temperatures || []).includes(selectedTemp)) return false;
          if (selectedFlavor !== 'all' && !(d.flavors || []).includes(selectedFlavor)) return false;
          if (sfOnly && !d.sugarFreeAvailable) return false;

          const nutri = window.BrewData.getDrinkNutrition(d, 'Medium', nutrition);
          if (maxCal > 0 && nutri && nutri.calories > maxCal) return false;
          if (maxCaf >= 0 && nutri && nutri.caffeine_mg > maxCaf) return false;

          if (q) {
            const hay = [d.name, d.description, d.category, ...(d.flavors || []), ...(d.ingredients || [])].join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const hasActiveFilter = Boolean(q || selectedCat !== presetCategory || tabSecret || selectedTemp !== 'all' || selectedFlavor !== 'all' || maxCal > 0 || maxCaf >= 0 || sfOnly);
        const visibleList = (initialLimit > 0 && !expanded && !hasActiveFilter)
          ? filtered.slice(0, initialLimit)
          : filtered;

        if (countEl) {
          countEl.textContent = 'Showing ' + visibleList.length + ' of ' + filtered.length + ' matching items (' + drinks.length + ' total)';
        }

        if (!filtered.length) {
          gridEl.innerHTML = '<div class="card" style="grid-column:1/-1;"><p style="margin:0;">No drinks match the selected filters. Try clearing one of the filters to see more options.</p></div>';
          if (moreWrap) moreWrap.innerHTML = '';
          return;
        }

        gridEl.innerHTML = visibleList.map((d) => {
          const price = window.BrewData.getDrinkPrice(d, 'Medium', prices);
          const nutri = window.BrewData.getDrinkNutrition(d, 'Medium', nutrition);
          const relatedNames = (d.relatedIds || [])
            .map((rid) => drinks.find((x) => x.id === rid))
            .filter(Boolean)
            .slice(0, 2);

          return (
            '<article class="drink-card" id="drink-' + escapeHtml(d.id) + '">' +
              '<div class="drink-card-img">' +
                '<img src="' + escapeHtml(d.image) + '" alt="' + escapeHtml(d.name) + ' at 7 Brew Coffee" loading="lazy" width="640" height="400">' +
              '</div>' +
              '<div class="drink-card-body">' +
                '<div class="drink-card-meta">' +
                  '<span class="badge badge-accent">' + escapeHtml(d.category.replace(/-/g, ' ')) + '</span>' +
                  (d.sugarFreeAvailable ? '<span class="badge badge-sage">Sugar-Free Option</span>' : '') +
                  (d.isSecretMenu ? '<span class="badge badge-berry">Secret Menu</span>' : '') +
                '</div>' +
                '<h3>' + escapeHtml(d.name) + '</h3>' +
                '<p style="font-size:0.9rem;margin-bottom:0.75rem;">' + escapeHtml(d.description) + '</p>' +
                '<p style="font-size:0.8rem;color:var(--muted-light);margin-bottom:0.75rem;"><strong>Ingredients:</strong> ' + escapeHtml((d.ingredients || []).join(', ')) + '<br><strong>Served:</strong> ' + escapeHtml((d.temperatures || []).join(' / ')) + '</p>' +
                '<div class="drink-card-specs">' +
                  '<div><span>Est. Med Price</span><strong>' + (price ? window.BrewData.formatMoney(price.typical) : 'Varies') + '</strong></div>' +
                  '<div><span>Est. Med Cal</span><strong>' + (nutri ? nutri.calories : 'N/A') + '</strong></div>' +
                  '<div><span>Est. Caffeine</span><strong>' + (nutri ? nutri.caffeine_mg + ' mg' : 'N/A') + '</strong></div>' +
                '</div>' +
                '<div class="drink-card-actions">' +
                  '<a class="btn btn-sm btn-primary" href="/7-brew-nutrition-calories/?drink=' + encodeURIComponent(d.id) + '#drink-builder">Customize &amp; Calc</a>' +
                  '<a class="btn btn-sm btn-outline" href="/7-brew-menu-prices/#price-compare">Compare Price</a>' +
                '</div>' +
                (relatedNames.length
                  ? '<div style="margin-top:0.75rem;padding-top:0.65rem;border-top:1px solid var(--border);font-size:0.8rem;color:var(--muted-light);">Similar: ' +
                    relatedNames.map((r) => '<a href="/7-brew-nutrition-calories/?drink=' + encodeURIComponent(r.id) + '#drink-builder">' + escapeHtml(r.name) + '</a>').join(', ') +
                    '</div>'
                  : '') +
              '</div>' +
            '</article>'
          );
        }).join('');

        if (moreWrap) {
          if (initialLimit > 0 && !hasActiveFilter && filtered.length > initialLimit) {
            moreWrap.innerHTML = expanded
              ? '<button type="button" class="btn btn-outline" data-toggle-more>Show Featured ' + initialLimit + ' Drinks</button>'
              : '<button type="button" class="btn btn-primary" data-toggle-more>Show All ' + filtered.length + ' Menu Items &darr;</button>';
            const btn = moreWrap.querySelector('[data-toggle-more]');
            if (btn) {
              btn.addEventListener('click', () => {
                expanded = !expanded;
                render();
              });
            }
          } else {
            moreWrap.innerHTML = '';
          }
        }
      }

      tabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          tabBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          activeTabCategory = btn.getAttribute('data-cat-tab') || 'all';
          if (catSelect) {
            const existsInSelect = Array.from(catSelect.options).some((o) => o.value === activeTabCategory);
            catSelect.value = existsInSelect ? activeTabCategory : 'all';
          }
          render();
        });
      });

      [searchInput, catSelect, tempSelect, flavorSelect, calSelect, cafSelect, sfCheck].forEach((el) => {
        if (!el) return;
        el.addEventListener(el.type === 'text' || el.type === 'search' ? 'input' : 'change', () => {
          if (el === catSelect) {
            activeTabCategory = catSelect.value;
            tabBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-cat-tab') === activeTabCategory));
          }
          render();
        });
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          activeTabCategory = presetCategory;
          expanded = false;
          tabBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-cat-tab') === 'all'));
          if (searchInput) searchInput.value = '';
          if (catSelect) catSelect.value = presetCategory;
          if (tempSelect) tempSelect.value = 'all';
          if (flavorSelect) flavorSelect.value = 'all';
          if (calSelect) calSelect.value = '0';
          if (cafSelect) cafSelect.value = '-1';
          if (sfCheck) sfCheck.checked = false;
          render();
        });
      }

      render();
    } catch (err) {
      gridEl.innerHTML = '<div class="card"><p>Unable to load interactive menu explorer. Static menu tables remain available on this page.</p></div>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-menu-explorer]').forEach(initExplorer);
  });
})();
