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
├── job.html            # Cleaner's job card (opened from a booking text)
├── tools/sync-prices.mjs  # Writes prices from data.js into the pages
├── 404.html            # Custom not-found
├── robots.txt          # Search + AI crawler allowlist
├── sitemap.xml         # XML sitemap
├── CNAME               # Custom domain (mirrors the Pages setting)
└── assets/
    ├── styles.css      # Full design system (glassmorphism, mobile-first)
    ├── data.js         # THE price list + business details (edit prices here)
    ├── schedule.json   # Days marked as full
    ├── app.js          # Quote calculator, text booking, menus (vanilla JS)
    ├── job.js          # Cleaner's job card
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

## Everything runs from this repo

There is no server, database or outside service. Bookings travel by text message, and the
only "admin" is editing two small files here (GitHub's website and phone app both let you
edit a file and save it — the site republishes itself in about a minute).

### Change a price — `assets/data.js`

Every price is in the `PRICING` list in **`assets/data.js`**, and nowhere else. Change the
number, save, done: the calculator, the pricing page, the home page and the booking text all
follow. (The publish step runs `node tools/sync-prices.mjs`, which writes the numbers into
the pages; `node tools/sync-prices.mjs --check` tells you if anything is out of step.)

Prices that sit where a tag cannot go (the search-engine data and page descriptions) are written
as `{{p:path}}` and filled in on the published copy by the same tool.

### Changing prices without touching code — the owner page

`/admin.html` ("Owner login" in the footer) is a sign-in page where the owner changes any price
and marks days as full, then presses Publish. The site updates about a minute later.

How it works with no server: publishing writes `assets/data.js` and `assets/schedule.json`
straight to this repository through GitHub, which redeploys the site. GitHub only accepts that
with an access key, so the key is entered **once, ever**:

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate.
2. Repository access: only `SolarMason/rainn`. Permission: **Contents — Read and write**. Nothing
   else. Expiration: none.
3. Open `/admin.html`, paste the key, and type the owner password.

The page locks the key with that password and saves it as `assets/owner-key.json`. From then on
the owner signs in on any device with the password alone. The password is never stored anywhere.

Because the locked key is public, **the password is the only lock**: someone who guesses it could
change the website's files (nothing else — the key reaches only this repository, and every change
can be undone from the history). To change the password or replace the key, open `/admin.html`,
choose "setting up again", and repeat step 3; then delete the old key on GitHub.

### Mark a day as full — `assets/schedule.json`

```json
{
  "booked": ["2027-01-01", "2027-01-16"],
  "note": "Holiday week — limited openings."
}
```

Days listed under `booked` disappear from the "Next open days" picker and are refused with
"the next opening is …". `note` is an optional line shown under the picker. Sundays are
always closed (set in `assets/data.js`).

### How a booking flows

1. The customer builds a quote and taps **Text my request** — their Messages app opens with
   the request written out, addressed to the business line.
2. The last line of that text is a **Job details** link. Tapping it opens the job card
   (`job.html`): address with directions, entry notes, what was quoted, and the room-by-room
   checklist for that exact clean, with boxes to tick.
3. The job card has ready-made texts back to the customer — **Confirm booking**,
   **On my way**, **All done** — and a button to send the job on to a cleaner.

The job's details ride inside the link itself; nothing is stored online. Ticks and the
customer's number are remembered only on the phone that entered them. Returning customers
are offered "Book it again" from what their own phone remembers.

The checklist on the job card is read from `checklist.html`, so editing that page updates
both.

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
