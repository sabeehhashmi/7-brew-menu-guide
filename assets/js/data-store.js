/**
 * BrewIndex Data Store
 * Loads and caches structured JSON data from /data/ with zero external dependencies.
 */
(function () {
  const cache = {};

  function getBasePath() {
    // Works both at site root (/) and on nested static subpaths
    return '/data/';
  }

  async function fetchJson(filename) {
    if (cache[filename]) return cache[filename];
    const url = getBasePath() + filename;
    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load ' + url + ' (' + res.status + ')');
        return res.json();
      })
      .catch((err) => {
        console.error('[BrewData] Error loading ' + filename + ':', err);
        throw err;
      });
    cache[filename] = promise;
    return promise;
  }

  async function loadAll() {
    const [categories, drinks, flavors, prices, nutrition, customizations, locations] = await Promise.all([
      fetchJson('categories.json'),
      fetchJson('drinks.json'),
      fetchJson('flavors.json'),
      fetchJson('prices.json'),
      fetchJson('nutrition.json'),
      fetchJson('customizations.json'),
      fetchJson('locations.json')
    ]);
    return { categories, drinks, flavors, prices, nutrition, customizations, locations };
  }

  function getDrinkPrice(drink, size, pricesData) {
    const cat = pricesData.categories[drink.priceKey];
    if (!cat) return null;
    const chosenSize = cat.sizes[size] ? size : Object.keys(cat.sizes)[0];
    return { size: chosenSize, ...cat.sizes[chosenSize] };
  }

  function getDrinkNutrition(drink, size, nutritionData) {
    const item = nutritionData.items[drink.nutritionKey];
    if (!item) return null;
    const chosenSize = item.sizes[size] ? size : Object.keys(item.sizes)[0];
    return {
      size: chosenSize,
      dataConfidence: item.dataConfidence,
      label: item.label,
      ...item.sizes[chosenSize]
    };
  }

  function formatMoney(num) {
    if (typeof num !== 'number' || Number.isNaN(num)) return 'N/A';
    return '$' + num.toFixed(2);
  }

  function getCategoryPageUrl(categoryId, categoriesData) {
    const found = (categoriesData.categories || []).find((c) => c.id === categoryId);
    return found ? found.pageUrl : '/7-brew-menu/';
  }

  window.BrewData = {
    fetchJson,
    loadAll,
    getDrinkPrice,
    getDrinkNutrition,
    formatMoney,
    getCategoryPageUrl
  };
})();
