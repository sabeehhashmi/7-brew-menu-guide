/**
 * BrewIndex Interactive Drink Builder & Nutrition Calculator
 * Mounts on any container with [data-drink-builder].
 * Transparently separates baseline data from estimated customization deltas.
 */
(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initBuilder(root) {
    if (!window.BrewData) return;

    const drinkSelect = root.querySelector('[data-builder-drink]');
    const sizeSelect = root.querySelector('[data-builder-size]');
    const tempSelect = root.querySelector('[data-builder-temp]');
    const milkSelect = root.querySelector('[data-builder-milk]');
    const sweetSelect = root.querySelector('[data-builder-sweet]');
    const flavorBox = root.querySelector('[data-builder-flavors]');
    const extrasBox = root.querySelector('[data-builder-extras]');
    const summaryBox = root.querySelector('[data-builder-summary]');
    const relatedBox = root.querySelector('[data-builder-related]');

    if (!drinkSelect || !summaryBox) return;

    try {
      const data = await window.BrewData.loadAll();
      const drinks = data.drinks.drinks.filter((d) => d.category !== 'food-items');
      const flavors = data.flavors.flavors;
      const custom = data.customizations;
      const prices = data.prices;
      const nutrition = data.nutrition;

      const state = {
        drinkId: drinks[0].id,
        size: 'Medium',
        temp: 'Iced',
        milkId: 'standard',
        sweetId: 'regular',
        addedFlavors: [],
        extras: []
      };

      // Check URL query param ?drink=...
      const params = new URLSearchParams(window.location.search);
      const paramDrink = params.get('drink');
      if (paramDrink && drinks.some((d) => d.id === paramDrink)) {
        state.drinkId = paramDrink;
      }

      // Populate drink select
      drinkSelect.innerHTML = drinks.map((d) =>
        '<option value="' + escapeHtml(d.id) + '">' + escapeHtml(d.name) + ' (' + escapeHtml(d.category) + ')</option>'
      ).join('');
      drinkSelect.value = state.drinkId;

      // Populate milk select
      if (milkSelect) {
        milkSelect.innerHTML = custom.milks.map((m) =>
          '<option value="' + escapeHtml(m.id) + '">' + escapeHtml(m.name) + (m.priceDelta > 0 ? ' (+' + window.BrewData.formatMoney(m.priceDelta) + ')' : '') + '</option>'
        ).join('');
      }

      // Populate sweetness select
      if (sweetSelect) {
        sweetSelect.innerHTML = custom.sweetness.map((s) =>
          '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>'
        ).join('');
      }

      // Populate popular flavor chips (up to 16 top flavors for clean UX)
      if (flavorBox) {
        const topFlavors = flavors.slice(0, 16);
        flavorBox.innerHTML = topFlavors.map((f) =>
          '<button type="button" class="chip-btn" data-flavor-id="' + escapeHtml(f.id) + '">' +
            escapeHtml(f.name) + (f.sugarFreeAvailable ? ' (SF)' : '') +
          '</button>'
        ).join('');

        flavorBox.querySelectorAll('[data-flavor-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const fid = btn.getAttribute('data-flavor-id');
            const idx = state.addedFlavors.indexOf(fid);
            if (idx >= 0) {
              state.addedFlavors.splice(idx, 1);
              btn.classList.remove('active');
            } else if (state.addedFlavors.length < 3) {
              state.addedFlavors.push(fid);
              btn.classList.add('active');
            }
            updateSummary();
          });
        });
      }

      // Populate extras chips
      if (extrasBox) {
        extrasBox.innerHTML = custom.extras.map((ex) =>
          '<button type="button" class="chip-btn" data-extra-id="' + escapeHtml(ex.id) + '">' +
            escapeHtml(ex.name) + ' (+' + window.BrewData.formatMoney(ex.priceDelta) + ')' +
          '</button>'
        ).join('');

        extrasBox.querySelectorAll('[data-extra-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const eid = btn.getAttribute('data-extra-id');
            const idx = state.extras.indexOf(eid);
            if (idx >= 0) {
              state.extras.splice(idx, 1);
              btn.classList.remove('active');
            } else {
              state.extras.push(eid);
              btn.classList.add('active');
            }
            updateSummary();
          });
        });
      }

      function syncDrinkOptions() {
        const drink = drinks.find((d) => d.id === state.drinkId) || drinks[0];
        if (sizeSelect) {
          sizeSelect.innerHTML = (drink.sizes || ['Small', 'Medium', 'Large']).map((sz) => {
            const meta = custom.sizes.find((x) => x.id === sz);
            return '<option value="' + escapeHtml(sz) + '">' + escapeHtml(meta ? meta.label : sz) + '</option>';
          }).join('');
          if (!drink.sizes.includes(state.size)) state.size = drink.sizes[0];
          sizeSelect.value = state.size;
        }
        if (tempSelect) {
          tempSelect.innerHTML = (drink.temperatures || ['Iced']).map((t) =>
            '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>'
          ).join('');
          if (!drink.temperatures.includes(state.temp)) state.temp = drink.temperatures[0];
          tempSelect.value = state.temp;
        }
      }

      function updateSummary() {
        const drink = drinks.find((d) => d.id === state.drinkId) || drinks[0];
        const baseNutri = window.BrewData.getDrinkNutrition(drink, state.size, nutrition);
        const basePrice = window.BrewData.getDrinkPrice(drink, state.size, prices);
        const sizeObj = custom.sizes.find((s) => s.id === state.size) || { deltaScale: 1 };
        const milkObj = custom.milks.find((m) => m.id === state.milkId) || custom.milks[0];
        const sweetObj = custom.sweetness.find((s) => s.id === state.sweetId) || custom.sweetness[0];

        let cal = baseNutri ? baseNutri.calories : 0;
        let sugar = baseNutri ? baseNutri.sugar_g : 0;
        let carbs = baseNutri ? baseNutri.carbs_g : 0;
        let fat = baseNutri ? baseNutri.fat_g : 0;
        let protein = baseNutri ? baseNutri.protein_g : 0;
        let caffeine = baseNutri ? baseNutri.caffeine_mg : 0;
        let estPrice = basePrice ? basePrice.typical : 0;

        // Blended adjustment if user picks Blended on a non-chiller drink
        if (state.temp === 'Blended' && drink.category !== 'chillers' && drink.category !== 'smoothies' && drink.category !== 'milkshakes') {
          cal += Math.round(90 * sizeObj.deltaScale);
          sugar += Math.round(16 * sizeObj.deltaScale);
          carbs += Math.round(18 * sizeObj.deltaScale);
          estPrice += 0.50;
        }

        // Milk adjustment (only if milk is relevant)
        const nonDairyBase = ['7-energy', '7-fizz', 'teas', 'lemonades', 'smoothies'].includes(drink.category);
        if (!nonDairyBase && milkObj.id !== 'standard' && milkObj.id !== 'none') {
          cal += Math.round(milkObj.calDelta * sizeObj.deltaScale);
          fat += Math.round(milkObj.fatDelta * sizeObj.deltaScale);
          sugar += Math.round(milkObj.sugarDelta * sizeObj.deltaScale);
          carbs += Math.round(milkObj.carbDelta * sizeObj.deltaScale);
          protein += Math.round(milkObj.proteinDelta * sizeObj.deltaScale);
          estPrice += milkObj.priceDelta;
        }

        // Sweetness / Sugar-Free adjustment
        if (sweetObj.sugarFree && drink.sugarFreeAvailable) {
          if (drink.category === '7-energy') {
            cal = 10;
            sugar = 0;
            carbs = 2;
          } else {
            const syrupReduction = Math.round(sugar * 0.65);
            sugar = Math.max(0, sugar - syrupReduction);
            carbs = Math.max(0, carbs - syrupReduction);
            cal = Math.max(10, cal - syrupReduction * 4);
          }
        } else if (sweetObj.syrupMultiplier !== 1.0) {
          const diffFactor = sweetObj.syrupMultiplier - 1.0;
          const sugarDelta = Math.round(Math.min(sugar, 32) * diffFactor);
          sugar = Math.max(0, sugar + sugarDelta);
          carbs = Math.max(0, carbs + sugarDelta);
          cal = Math.max(0, cal + sugarDelta * 4);
        }

        // Extra added flavors
        const chosenFlavorObjs = state.addedFlavors
          .map((fid) => flavors.find((f) => f.id === fid))
          .filter(Boolean);
        chosenFlavorObjs.forEach((f) => {
          if (!(sweetObj.sugarFree && f.sugarFreeAvailable)) {
            const mult = sweetObj.syrupMultiplier || 1;
            cal += Math.round(f.estCaloriesPerServing * 0.5 * mult);
            sugar += Math.round(f.estSugarG * 0.5 * mult);
            carbs += Math.round(f.estSugarG * 0.5 * mult);
          }
        });

        // Extras
        const chosenExtraObjs = state.extras
          .map((eid) => custom.extras.find((e) => e.id === eid))
          .filter(Boolean);
        chosenExtraObjs.forEach((ex) => {
          cal += ex.calDelta;
          sugar += ex.sugarDelta;
          carbs += ex.carbDelta;
          fat += ex.fatDelta;
          protein += ex.proteinDelta;
          caffeine += ex.caffeineDelta;
          estPrice += ex.priceDelta;
        });

        // Clamp non-negative
        cal = Math.max(0, Math.round(cal));
        sugar = Math.max(0, Math.round(sugar));
        carbs = Math.max(0, Math.round(carbs));
        fat = Math.max(0, Math.round(fat));
        protein = Math.max(0, Math.round(protein));
        caffeine = Math.max(0, Math.round(caffeine));

        // Build Drive-Thru Order Script
        const orderParts = [
          state.size,
          state.temp,
          sweetObj.id !== 'regular' ? sweetObj.name : '',
          drink.name
        ].filter(Boolean);

        if (!nonDairyBase && milkObj.id !== 'standard') {
          orderParts.push('with ' + milkObj.name);
        }
        if (chosenFlavorObjs.length) {
          orderParts.push('+ ' + chosenFlavorObjs.map((f) => f.name).join(' & ') + ' syrup');
        }
        if (chosenExtraObjs.length) {
          orderParts.push('+ ' + chosenExtraObjs.map((e) => e.name).join(', '));
        }
        const orderScript = '"Can I get a ' + orderParts.join(' ') + ', please?"';

        const sfWarning = sweetObj.sugarFree && !drink.sugarFreeAvailable
          ? '<p style="font-size:0.82rem;color:#F7C888;margin-top:0.5rem;">Note: ' + escapeHtml(drink.name) + ' uses a standard base that is not available fully sugar-free at most stands.</p>'
          : '';

        summaryBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">' +
            '<div>' +
              '<span class="badge badge-accent" style="margin-bottom:0.4rem;">Estimated Build Summary</span>' +
              '<h3 style="margin-bottom:0.2rem;">' + escapeHtml(state.size + ' ' + state.temp + ' ' + drink.name) + '</h3>' +
            '</div>' +
            '<div style="text-align:right;">' +
              '<div style="font-size:0.75rem;color:#94A3B8;">Est. US Price</div>' +
              '<div style="font-size:1.55rem;font-weight:800;color:#FF6B77;">' + window.BrewData.formatMoney(estPrice) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="order-script">' +
            '<div style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.06em;color:#7CC7EC;font-weight:700;margin-bottom:0.25rem;">Drive-Thru Order Script</div>' +
            '<div id="builder-order-text">' + escapeHtml(orderScript) + '</div>' +
            '<button type="button" class="btn btn-sm btn-primary" style="margin-top:0.65rem;" id="copy-order-btn">Copy Order</button>' +
          '</div>' +
          '<div class="nutrition-grid">' +
            '<div class="nutri-cell"><strong>' + cal + '</strong><span>Calories</span></div>' +
            '<div class="nutri-cell"><strong>' + sugar + 'g</strong><span>Sugar</span></div>' +
            '<div class="nutri-cell"><strong>' + carbs + 'g</strong><span>Carbs</span></div>' +
            '<div class="nutri-cell"><strong>' + fat + 'g</strong><span>Fat</span></div>' +
            '<div class="nutri-cell"><strong>' + protein + 'g</strong><span>Protein</span></div>' +
            '<div class="nutri-cell"><strong>' + caffeine + 'mg</strong><span>Caffeine</span></div>' +
          '</div>' +
          sfWarning +
          '<p style="font-size:0.78rem;margin-bottom:0;"><strong>Data Transparency:</strong> Baseline confidence: <em>' + escapeHtml(baseNutri ? baseNutri.dataConfidence : 'estimated') + '</em>. Calculations use documented ingredient deltas; exact nutrition and local franchise pricing vary by stand and barista pour.</p>';

        const copyBtn = summaryBox.querySelector('#copy-order-btn');
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            if (navigator.clipboard) {
              navigator.clipboard.writeText(orderScript).then(() => {
                copyBtn.textContent = 'Copied!';
                setTimeout(() => { copyBtn.textContent = 'Copy Order'; }, 1600);
              });
            }
          });
        }

        // Render Related Drinks
        if (relatedBox) {
          const rels = (drink.relatedIds || [])
            .map((rid) => drinks.find((x) => x.id === rid))
            .filter(Boolean);
          if (rels.length) {
            relatedBox.innerHTML =
              '<h3 style="margin-bottom:0.75rem;">Related Drinks to Try</h3>' +
              '<div class="grid-3">' +
              rels.slice(0, 3).map((r) => {
                const rp = window.BrewData.getDrinkPrice(r, 'Medium', prices);
                return (
                  '<div class="card card-hover">' +
                    '<h4 style="margin-bottom:0.3rem;">' + escapeHtml(r.name) + '</h4>' +
                    '<p style="font-size:0.86rem;margin-bottom:0.65rem;">' + escapeHtml(r.description) + '</p>' +
                    '<div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">' +
                      '<span style="font-size:0.82rem;font-weight:700;color:var(--accent-dark);">Est. Med: ' + (rp ? window.BrewData.formatMoney(rp.typical) : 'Varies') + '</span>' +
                      '<button type="button" class="btn btn-sm btn-outline" data-load-drink="' + escapeHtml(r.id) + '">Load</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              '</div>';

            relatedBox.querySelectorAll('[data-load-drink]').forEach((b) => {
              b.addEventListener('click', () => {
                state.drinkId = b.getAttribute('data-load-drink');
                drinkSelect.value = state.drinkId;
                syncDrinkOptions();
                updateSummary();
                root.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            });
          }
        }
      }

      drinkSelect.addEventListener('change', () => {
        state.drinkId = drinkSelect.value;
        syncDrinkOptions();
        updateSummary();
      });
      if (sizeSelect) sizeSelect.addEventListener('change', () => { state.size = sizeSelect.value; updateSummary(); });
      if (tempSelect) tempSelect.addEventListener('change', () => { state.temp = tempSelect.value; updateSummary(); });
      if (milkSelect) milkSelect.addEventListener('change', () => { state.milkId = milkSelect.value; updateSummary(); });
      if (sweetSelect) sweetSelect.addEventListener('change', () => { state.sweetId = sweetSelect.value; updateSummary(); });

      syncDrinkOptions();
      updateSummary();
    } catch (err) {
      summaryBox.innerHTML = '<p>Unable to initialize the interactive Drink Builder. Please reload the page.</p>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-drink-builder]').forEach(initBuilder);
  });
})();
