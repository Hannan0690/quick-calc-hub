/**
 * ============================================================
 * GOOGLE ADSENSE CONFIGURATION — QUICK CALC HUB
 * ============================================================
 * Replace the placeholder values below with your real details
 * once Google approves your AdSense account:
 *
 * 1. enabled: Set to `true` after you enter your real pub ID.
 * 2. clientId: Your Publisher ID from AdSense -> Account -> Account info
 *    Format: "ca-pub-1234567890123456"
 * 3. slots: Create responsive Display ad units in AdSense -> Ads -> By ad unit
 *    and paste each numeric Slot ID below.
 * 4. Also update `ads.txt` in the root folder with your pub ID.
 */
window.ADSENSE_CONFIG = {
  enabled: false,
  clientId: "ca-pub-XXXXXXXXXXXXXXXX",
  siteUrl: "https://hannan0690.github.io/quick-calc-hub",
  contactEmail: "hello@yourdomain.com",
  siteName: "Quick Calc Hub",
  lastUpdated: "December 2026",
  slots: {
    headerBanner: "0000000001",   // Top leaderboard (responsive horizontal)
    inContent: "0000000002",      // Below calculator result (high viewability)
    sidebar: "0000000003",        // Right sidebar sticky rectangle (desktop)
    footerBanner: "0000000004"    // Above footer (responsive)
  }
};
