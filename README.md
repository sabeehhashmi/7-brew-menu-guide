# 7 Brew Menu â€” Independent 7 Brew Menu Static Website

A 100% static, high-performance, SEO-engineered informational website covering the US 7 Brew Coffee menu, estimated prices, nutrition & calories, 7 Energy flavors, teas, smoothies & chillers, secret menu combinations, and drive-thru hours.

## Technology Stack (Zero Frameworks, Zero Backend)
- **HTML5** â€” Individual crawlable static HTML files for the homepage, all 9 SEO landing pages, and 5 legal/trust pages.
- **CSS3** â€” Single lightweight design system (`/assets/css/main.css`) with responsive grids and zero third-party CSS frameworks.
- **Vanilla JavaScript** â€” Modular client-side scripts (`/assets/js/data-store.js`, `site.js`, `menu-explorer.js`, `drink-builder.js`, `price-compare.js`).
- **Structured JSON** â€” All menu, flavor, pricing, nutrition, customization, and location data stored cleanly in `/data/*.json`.

## Folder Structure
- `/index.html` â€” Homepage
- `/7-brew-menu/index.html` â€” Full filterable menu (all 19 categories)
- `/7-brew-coffee-menu/index.html` â€” 7 Originals, Espresso, Lattes, Mochas, Breves & Cold Brew
- `/7-brew-menu-prices/index.html` â€” Complete estimated price list & side-by-side comparison tool
- `/7-brew-nutrition-calories/index.html` â€” Interactive Nutrition Calculator & Sugar-Free guide
- `/7-brew-smoothies-chillers/index.html` â€” Smoothies, Chillers & Milkshakes
- `/7-brew-energy-drinks/index.html` â€” 7 Energy & 7 Fizz
- `/7-brew-tea-menu/index.html` â€” Iced Teas, Chai, Matcha & Lemonades
- `/7-brew-secret-menu/index.html` â€” Secret Menu formulas
- `/7-brew-locations-hours/index.html` â€” US Drive-Thru hours & regional availability
- `/about/`, `/contact/`, `/privacy-policy/`, `/terms/`, `/disclaimer/` â€” AdSense-ready trust & legal pages
- `/data/` â€” `categories.json`, `drinks.json`, `flavors.json`, `prices.json`, `nutrition.json`, `customizations.json`, `locations.json`
- `/assets/css/`, `/assets/js/`, `/assets/images/`
- `/robots.txt`, `/sitemap.xml`

## Local Preview
Because the interactive tools load `/data/*.json` via `fetch()`, serve the folder over HTTP (not `file://`):
```powershell
python -m http.server 8080 --directory D:\Projects\7-brew-menu-guide
```
Then open `http://localhost:8080`.

See [docs/DATA-UPDATE-AND-DEPLOYMENT.md](docs/DATA-UPDATE-AND-DEPLOYMENT.md) for data update procedures and static hosting deployment steps (Cloudflare Pages, Netlify, Vercel, GitHub Pages).
