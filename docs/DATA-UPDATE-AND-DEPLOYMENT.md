# Data Update Process & Static Hosting Deployment Guide

## 1. Updating Menu, Prices, Flavors, or Nutrition Data

All interactive features (Global Search, Menu Filters, Drink Builder, Nutrition Calculator, and Price Comparison) read directly from the 7 JSON files in `/data/`. You do **not** need to edit JavaScript code to add drinks or adjust prices.

### Step-by-Step Update Workflow
1. **Update `/data/prices.json`**: Adjust `min`, `typical`, or `max` values for any category or add-on, and update `"lastUpdated"`.
2. **Update `/data/drinks.json`**: Add a new drink object using an existing `category`, `priceKey`, and `nutritionKey`, with `sourceUrl`, `verificationStatus`, and `lastVerified`.
3. **Update `/data/flavors.json` or `/data/nutrition.json`**: Add seasonal syrups or update baseline macros.
4. **Sync Static SEO Tables**: For major price or seasonal drink changes, also update the static HTML summary tables on `/7-brew-menu-prices/index.html` or `/7-brew-nutrition-calories/index.html` so search engine crawlers see identical figures without executing JavaScript.
5. **Validate JSON**: Run a quick JSON syntax check before deploying:
   ```powershell
   Get-ChildItem D:\Projects\7-brew-menu-guide\data\*.json | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json | Out-Null; "$($_.Name): VALID" }
   ```

## 2. Replacing the Production Domain

Before going live, replace `https://7brew-menu.oqbrex.com` with your actual domain across:
- Canonical `<link>` and `og:url` / `og:image` tags in all HTML files
- `robots.txt`
- `sitemap.xml`
- JSON-LD structured data blocks

## 3. Static Hosting Deployment (Zero Backend Required)

### Option A: Cloudflare Pages (Recommended â€” Fastest Global Edge)
1. Push `D:\Projects\7-brew-menu-guide` to a GitHub repository (or drag-and-drop the folder in Cloudflare Pages Direct Upload).
2. Set **Build command** to empty (`None`) and **Build output directory** to `/`.
3. Add your custom domain and enable Automatic HTTPS + Brotli compression.

### Option B: Netlify
1. Drag and drop the `7-brew-menu-guide` folder into Netlify Drop, or connect your Git repository with publish directory `.`.
2. Clean folder URLs (`/7-brew-menu/`, `/7-brew-coffee-menu/`, etc.) work automatically out of the box.

### Option C: Vercel / GitHub Pages
1. Deploy as a static site (`Output Directory: .`, no build step).
2. Submit `https://yourdomain.com/sitemap.xml` in Google Search Console after deployment.
