/**
 * BrewIndex Global Site Navigation & Website-Wide Search
 */
(function () {
  function initHeader() {
    const header = document.querySelector('.site-header');
    if (header) {
      window.addEventListener('scroll', () => {
        header.classList.toggle('scrolled', window.scrollY > 12);
      }, { passive: true });
    }

    // Desktop dropdown toggle
    document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
      const btn = dropdown.querySelector('.dropdown-toggle');
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(isOpen));
      });
    });

    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-dropdown.open').forEach((d) => {
        d.classList.remove('open');
        const btn = d.querySelector('.dropdown-toggle');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    });

    // Mobile drawer
    const mobileBtn = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-nav-drawer');
    if (mobileBtn && drawer) {
      mobileBtn.addEventListener('click', () => {
        const isOpen = drawer.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }
  }

  function initGlobalSearch() {
    const overlay = document.getElementById('search-overlay');
    const openBtns = document.querySelectorAll('[data-open-search]');
    const closeBtn = document.getElementById('search-close-btn');
    const input = document.getElementById('global-search-input');
    const resultsBox = document.getElementById('global-search-results');

    if (!overlay || !input || !resultsBox) return;

    let cachedData = null;

    async function ensureData() {
      if (!cachedData && window.BrewData) {
        const [drinks, categories, prices, nutrition] = await Promise.all([
          window.BrewData.fetchJson('drinks.json'),
          window.BrewData.fetchJson('categories.json'),
          window.BrewData.fetchJson('prices.json'),
          window.BrewData.fetchJson('nutrition.json')
        ]);
        cachedData = { drinks: drinks.drinks, categories, prices, nutrition };
      }
      return cachedData;
    }

    function openSearch(prefill) {
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      if (typeof prefill === 'string') {
        input.value = prefill;
      }
      input.focus();
      renderResults(input.value);
    }

    function closeSearch() {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    openBtns.forEach((btn) => btn.addEventListener('click', () => openSearch('')));
    if (closeBtn) closeBtn.addEventListener('click', closeSearch);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSearch();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) closeSearch();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch('');
      }
    });

    // Wire up any inline hero search forms & quick-tag pills
    document.querySelectorAll('[data-hero-search-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = form.querySelector('input')?.value || '';
        openSearch(q);
      });
    });

    document.querySelectorAll('[data-quick-search]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSearch(btn.getAttribute('data-quick-search') || '');
      });
    });

    async function renderResults(query) {
      const q = (query || '').trim().toLowerCase();
      resultsBox.innerHTML = '<p style="margin:0;">Loading menu catalog...</p>';
      try {
        const data = await ensureData();
        if (!data) return;

        const matches = data.drinks.filter((d) => {
          if (!q) return d.popular;
          const haystack = [
            d.name,
            d.category,
            d.subCategory,
            d.description,
            ...(d.flavors || []),
            ...(d.ingredients || [])
          ].join(' ').toLowerCase();
          return haystack.includes(q);
        }).slice(0, 12);

        if (!matches.length) {
          resultsBox.innerHTML = '<p>No drinks matched "<strong>' + escapeHtml(query) + '</strong>". Try searching for <em>Blondie</em>, <em>7 Energy</em>, <em>Matcha</em>, <em>Caramel</em>, or <em>Sugar-Free</em>.</p>';
          return;
        }

        const heading = q
          ? '<p style="font-size:0.85rem;margin-bottom:0.75rem;">Showing ' + matches.length + ' match' + (matches.length === 1 ? '' : 'es') + ' for "<strong>' + escapeHtml(query) + '</strong>"</p>'
          : '<p style="font-size:0.85rem;margin-bottom:0.75rem;">Popular 7 Brew Drinks (type any name, flavor, or ingredient)</p>';

        const html = matches.map((d) => {
          const price = window.BrewData.getDrinkPrice(d, 'Medium', data.prices);
          const nutri = window.BrewData.getDrinkNutrition(d, 'Medium', data.nutrition);
          const pageUrl = d.isSecretMenu
            ? '/7-brew-secret-menu/'
            : window.BrewData.getCategoryPageUrl(d.category, data.categories);
          return (
            '<div class="search-result-item">' +
              '<div>' +
                '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.25rem;">' +
                  '<strong>' + escapeHtml(d.name) + '</strong>' +
                  '<span class="badge badge-muted">' + escapeHtml(d.category) + '</span>' +
                  (d.sugarFreeAvailable ? '<span class="badge badge-sage">SF Option</span>' : '') +
                  (d.isSecretMenu ? '<span class="badge badge-berry">Secret Menu</span>' : '') +
                '</div>' +
                '<div style="font-size:0.84rem;color:var(--muted);">' +
                  escapeHtml(d.description) +
                '</div>' +
                '<div style="font-size:0.8rem;color:var(--muted-light);margin-top:0.25rem;">' +
                  'Est. Med: ' + (price ? window.BrewData.formatMoney(price.typical) : 'Varies') +
                  ' &middot; Est. Cal: ' + (nutri ? nutri.calories + ' cal' : 'Varies') +
                  ' &middot; Flavors: ' + escapeHtml((d.flavors || []).join(', ')) +
                '</div>' +
              '</div>' +
              '<div style="display:flex;flex-direction:column;gap:0.35rem;flex-shrink:0;">' +
                '<a class="btn btn-sm btn-primary" href="' + pageUrl + '">View Page</a>' +
                '<a class="btn btn-sm btn-outline" href="/7-brew-nutrition-calories/?drink=' + encodeURIComponent(d.id) + '#drink-builder">Customize</a>' +
              '</div>' +
            '</div>'
          );
        }).join('');

        resultsBox.innerHTML = heading + html;
      } catch (err) {
        resultsBox.innerHTML = '<p>Unable to load menu data right now. Please refresh the page.</p>';
      }
    }

    input.addEventListener('input', () => renderResults(input.value));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initBackToTop() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '&#8593;';
    document.body.appendChild(btn);

    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 520);
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeader();
    initGlobalSearch();
    initBackToTop();
  });
})();
