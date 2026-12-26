# Quick Calc Hub — All-in-One Calculator Website (Google AdSense Ready)

A fast, zero-dependency, mobile-friendly multi-page calculator website designed specifically for **SEO** and **Google AdSense approval**.

## Included Calculators (6 Dedicated Pages)
1. **BMI Calculator** (`bmi.html`) — Metric & Imperial units, WHO category badge, healthy weight range, visual scale.
2. **Age Calculator** (`age.html`) — Exact years/months/days, total months/weeks/days/hours, day of birth, next birthday countdown.
3. **Percentage Calculator** (`percentage.html`) — 4 tabs: `X% of Y`, `X is ?% of Y`, `% Change`, and `Discount + Sales Tax`.
4. **Loan & EMI Calculator** (`loan-emi.html`) — Multi-currency, monthly EMI, principal vs. interest bar, full yearly amortization schedule.
5. **Salary & Tax Calculator** (`salary-tax.html`) — Annual/monthly toggle, progressive US bracket estimate OR custom effective tax rate for any country, deductions breakdown.
6. **Electricity Bill Calculator** (`electricity-bill.html`) — Quick bill from kWh meter units + appliance-by-appliance estimator.

## Built-In AdSense Readiness
- **Centralized Ad Configuration** in `ads-config.js`
- **4 clean, clearly labeled ad slots** (`headerBanner`, `inContent`, `sidebar`, `footerBanner`) that display placeholders in development and automatically render live `<ins class="adsbygoogle">` units once configured
- **Compliance pages** required by Google AdSense review: `about.html`, `contact.html`, `privacy.html` (with Google AdSense/cookie disclosure), and `terms.html`
- **`ads.txt`**, **`robots.txt`**, and **`sitemap.xml`** templates
- **Rich SEO guides, formulas, examples, and FAQs** on each calculator page (helps pass AdSense's "low value content" check)

---

## How to Launch & Connect Google AdSense (Step-by-Step)

### 1. Deploy the Website to a Real Domain
Google AdSense requires a live, publicly accessible website (preferably on your own custom domain like `yourcalchub.com`).
- **Free static hosting options:** Netlify, Vercel, Cloudflare Pages, or GitHub Pages.
- Upload the entire `quick-calc-hub` folder (no build command needed — it's pure HTML/CSS/JS).

### 2. Update Domain & Email Placeholders
- In `ads-config.js`: update `siteUrl` and `contactEmail`.
- In `sitemap.xml` and `robots.txt`: replace `https://yourdomain.com` with your live domain.

### 3. Apply for Google AdSense
1. Go to [Google AdSense](https://www.google.com/adsense/start/) and sign in with your Google account.
2. Add your live domain URL and submit your site for review.
3. Google will give you your **Publisher ID** (`ca-pub-XXXXXXXXXXXXXXXX`).

### 4. Activate Live Ads in 2 Files
Once approved:
1. Open `ads-config.js`:
   - Set `enabled: true`
   - Set `clientId: "ca-pub-XXXXXXXXXXXXXXXX"` (your real Publisher ID)
   - In AdSense → **Ads → By ad unit**, create responsive Display ad units and paste each Slot ID into `slots.headerBanner`, `slots.inContent`, `slots.sidebar`, and `slots.footerBanner`.
2. Open `ads.txt`, uncomment the line, and replace `pub-XXXXXXXXXXXXXXXX` with your real Publisher ID (without `ca-`):
   ```
   google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
   ```
3. Re-deploy the updated files to your host.

### 5. Tips to Get Approved Faster & Earn More
- Never click your own ads (Google bans accounts for invalid traffic).
- Add more high-search calculators over time (e.g., Compound Interest, Mortgage, Tip, GPA, Calorie/BMR, Fuel Cost).
- Submit your `sitemap.xml` in **Google Search Console** so Google indexes every calculator page.
- Connect the contact form in `contact.html` to a free service like Formspree or Netlify Forms.
