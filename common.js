/**
 * Quick Calc Hub — Shared UI, Navigation & Google AdSense Loader
 */
(function () {
  const cfg = window.ADSENSE_CONFIG || {};
  const isLive =
    cfg.enabled === true &&
    typeof cfg.clientId === "string" &&
    /^ca-pub-\d{10,}$/.test(cfg.clientId);

  function loadAdSenseScript() {
    if (!isLive) return;
    if (document.querySelector('script[data-adsense-loader="true"]')) return;
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.clientId)}`;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-adsense-loader", "true");
    document.head.appendChild(s);
  }

  function renderAdSlots() {
    const slotNodes = document.querySelectorAll("[data-ad-slot-name]");
    slotNodes.forEach((node) => {
      const slotName = node.getAttribute("data-ad-slot-name");
      const slotId = (cfg.slots && cfg.slots[slotName]) || "";
      const sizeClass =
        slotName === "sidebar"
          ? "ad-sidebar"
          : slotName === "inContent"
          ? "ad-incontent"
          : slotName === "footerBanner"
          ? "ad-footer"
          : "ad-header";

      node.classList.add("ad-wrapper");
      node.innerHTML = `<span class="ad-label">Advertisement</span>`;

      if (isLive && /^\d{6,}$/.test(slotId)) {
        const ins = document.createElement("ins");
        ins.className = "adsbygoogle";
        ins.style.display = "block";
        ins.setAttribute("data-ad-client", cfg.clientId);
        ins.setAttribute("data-ad-slot", slotId);
        ins.setAttribute("data-ad-format", "auto");
        ins.setAttribute("data-full-width-responsive", "true");
        node.appendChild(ins);
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
          console.warn("AdSense push skipped:", err);
        }
      } else {
        const box = document.createElement("div");
        box.className = `ad-placeholder ${sizeClass}`;
        const labelMap = {
          headerBanner: "Top Responsive Ad Unit (728×90 / Mobile Banner)",
          inContent: "In-Content Responsive Ad Unit (High Viewability)",
          sidebar: "Sidebar Display Ad Unit (300×250 / 300×600)",
          footerBanner: "Footer Responsive Ad Unit (728×90 / Mobile Banner)"
        };
        box.innerHTML = `<strong>Google AdSense Slot: ${labelMap[slotName] || slotName}</strong><span>Configure your Publisher ID in <code>ads-config.js</code> to show live ads</span>`;
        node.appendChild(box);
      }
    });
  }

  function initHeaderToggle() {
    const toggle = document.querySelector(".nav-toggle");
    const links = document.querySelector(".nav-links");
    if (!toggle || !links) return;
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function initTabs() {
    document.querySelectorAll("[data-tab-group]").forEach((group) => {
      const buttons = group.querySelectorAll(".tab-btn");
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.getAttribute("data-tab");
          buttons.forEach((b) => b.classList.toggle("active", b === btn));
          const container = group.closest(".card") || document;
          container.querySelectorAll(".tab-panel").forEach((panel) => {
            panel.classList.toggle("active", panel.id === target);
          });
        });
      });
    });
  }

  function fillDynamicSiteInfo() {
    const year = new Date().getFullYear();
    document.querySelectorAll("[data-current-year]").forEach((el) => {
      el.textContent = String(year);
    });
    if (cfg.contactEmail) {
      document.querySelectorAll("[data-contact-email]").forEach((el) => {
        el.textContent = cfg.contactEmail;
        if (el.tagName === "A") el.href = `mailto:${cfg.contactEmail}`;
      });
    }
    if (cfg.lastUpdated) {
      document.querySelectorAll("[data-last-updated]").forEach((el) => {
        el.textContent = cfg.lastUpdated;
      });
    }
  }

  function initHomeSearch() {
    const input = document.getElementById("calc-search");
    if (!input) return;
    const cards = Array.from(document.querySelectorAll("#calc-grid .calc-card"));
    const empty = document.getElementById("search-empty");
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let visible = 0;
      cards.forEach((card) => {
        const text = card.textContent.toLowerCase();
        const show = !q || text.includes(q);
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });
      if (empty) empty.style.display = visible === 0 ? "block" : "none";
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadAdSenseScript();
    renderAdSlots();
    initHeaderToggle();
    initTabs();
    fillDynamicSiteInfo();
    initHomeSearch();
  });
})();
