# Rainns Management — Website

A mobile-first, iOS-glassmorphic website for **Rainns Management** professional cleaning services. Built as static HTML/CSS/JS — drop into a GitHub Pages repo and go live.

## What's included

```
/
├── index.html          # Home + self-quote calculator
├── services.html       # Full services page
├── pricing.html        # Complete pricing catalog + terms
├── checklist.html      # Room-by-room checklist
├── about.html          # About page
├── 404.html            # Custom not-found
├── robots.txt          # Search + AI crawler allowlist
├── sitemap.xml         # XML sitemap
├── CNAME               # Custom domain (mirrors the Pages setting)
└── assets/
    ├── styles.css      # Full design system (glassmorphism, mobile-first)
    ├── app.js          # Quote calculator + mobile nav (vanilla JS)
    ├── favicon.svg     # Vector favicon
    ├── apple-touch-icon.png  # iOS home-screen icon
    ├── og-image.png    # Social share image (1200×630)
    └── manifest.webmanifest  # PWA install manifest
```

## Deploy to GitHub Pages

The live site is **https://rainn.io**. Every push to `main` is published automatically by
`.github/workflows/static.yml` (Settings → Pages → Source: **GitHub Actions**). No build step.

### Custom domain

The domain is set in **Settings → Pages → Custom domain** (`rainn.io`); with the Actions
deploy that setting is what counts. The `CNAME` file is kept in step with it so a switch to
"Deploy from a branch" would not point the site at the wrong domain. Keep
**Enforce HTTPS** switched on.

DNS: **A records** for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
`185.199.111.153`, and a **CNAME** for `www` → `solarmason.github.io`.

## Editing the price catalog

All prices live in **two places** and must be kept in sync:

- **`assets/app.js`** — the `PRICING` object drives the live calculator (and the add-on prices shown inside it).
- **`pricing.html`** — the human-readable tables users browse.

To change a price:
1. Update the number in `PRICING` inside `app.js`.
2. Update the matching cell in `pricing.html`.
3. Commit both. GitHub Pages redeploys automatically.

## SEO checklist (already done)

- ✅ Semantic HTML5 (`<header>`, `<main>`, `<section>`, `<footer>`)
- ✅ Unique `<title>` + `<meta description>` per page
- ✅ Canonical URLs on every page
- ✅ Open Graph + Twitter Card meta
- ✅ JSON-LD structured data: `LocalBusiness`, `WebSite`, `BreadcrumbList`, `FAQPage`, `Service` (no review/rating markup until real reviews are shown on the page)
- ✅ `robots.txt` explicitly allows Google, Bing, Applebot, ChatGPT, Perplexity, Claude, Google-Extended
- ✅ `sitemap.xml` submitted (submit it manually in Google Search Console + Bing Webmaster Tools)
- ✅ Mobile-first responsive design with `viewport-fit=cover` (iOS safe areas)
- ✅ Fast: preconnect to Google Fonts, deferred JS, no third-party trackers
- ✅ Accessible: skip link, focus-visible outlines, ARIA labels, WCAG-AA contrast
- ✅ Manifest.webmanifest for PWA installability
- ✅ Favicon SVG (scales cleanly) + Apple touch icon

After deploying, submit `https://<yourdomain>/sitemap.xml` to:
- [Google Search Console](https://search.google.com/search-console)
- [Bing Webmaster Tools](https://www.bing.com/webmasters)

## Design system

**Colors** — soft brand palette from the printed catalog:
- Cream `#faf6ef`, Sage `#8a9a6b`, Blush `#e8a5b8`, Lavender `#b8a5d1`

**Fonts** — system-first with Google Fonts fallback:
- Serif display: Cormorant Garamond
- Script accents: Dancing Script
- Body: San Francisco / Helvetica Neue / system

**iOS glassmorphism** — `backdrop-filter: blur(20-28px) saturate(180%)` with soft aurora background gradients. Falls back gracefully on browsers without `backdrop-filter`.

**Mobile-first breakpoints** — everything starts at 320px width and enhances up. Mega menu on desktop, accordion nav on mobile. 44px minimum touch targets throughout.

## Local preview

```bash
cd rainns-site
python3 -m http.server 8000
# open http://localhost:8000
```

## Contact

Phone: **570.468.4396**
Email: **aresivan15@icloud.com**
