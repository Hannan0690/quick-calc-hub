/**
 * Quick Calc Hub — Shared UI, Theme, History Drawer, Toast & Google AdSense Loader
 */
(function () {
  const cfg = window.ADSENSE_CONFIG || {};
  const THEME_KEY = "qch_theme";
  const HISTORY_KEY = "qch_history_v1";
  const isLive =
    cfg.enabled === true &&
    typeof cfg.clientId === "string" &&
    /^ca-pub-\d{10,}$/.test(cfg.clientId);

  // Apply saved theme immediately to avoid flash
  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    const btn = document.getElementById("qch-theme-btn");
    if (btn) btn.innerHTML = theme === "dark" ? "☀" : "🌙";
  }

  applyTheme(getPreferredTheme());

  // Inject crisp brand favicon & header logo mark on every page
  function ensureBrandLogo() {
    if (!document.querySelector('link[rel="icon"]')) {
      const icon = document.createElement("link");
      icon.rel = "icon";
      icon.type = "image/svg+xml";
      icon.href = "favicon.svg";
      document.head.appendChild(icon);
    }
    if (!document.querySelector('link[rel="apple-touch-icon"]')) {
      const apple = document.createElement("link");
      apple.rel = "apple-touch-icon";
      apple.href = "favicon.svg";
      document.head.appendChild(apple);
    }
    document.querySelectorAll(".brand-mark").forEach((el) => {
      el.innerHTML = `<img src="favicon.svg" alt="Quick Calc Hub" style="width:100%;height:100%;border-radius:inherit;" />`;
      el.style.background = "none";
      el.style.padding = "0";
      el.style.overflow = "hidden";
    });
  }

  // History helpers
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistoryList(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25)));
    } catch (_) {}
  }

  function saveHistory(entry) {
    if (!entry || !entry.tool || !entry.result) return;
    const list = loadHistory();
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      tool: entry.tool,
      result: entry.result,
      detail: entry.detail || "",
      href: entry.href || window.location.pathname.split("/").pop() || "index.html",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    // Avoid duplicate consecutive entries
    if (list[0] && list[0].tool === item.tool && list[0].result === item.result && list[0].detail === item.detail) {
      return;
    }
    list.unshift(item);
    saveHistoryList(list);
    updateHistoryUI();
  }

  function showToast(msg) {
    let toast = document.getElementById("qch-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "qch-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function copyText(text, label = "Result copied!") {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(label)).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(label); } catch (_) { showToast("Copy failed"); }
    ta.remove();
  }

  function updateHistoryUI() {
    const list = loadHistory();
    const badge = document.getElementById("qch-history-count");
    if (badge) {
      badge.textContent = String(list.length);
      badge.style.display = list.length ? "inline-grid" : "none";
    }

    const body = document.getElementById("qch-history-body");
    if (body) {
      if (!list.length) {
        body.innerHTML = `<p style="color:var(--text-light); font-size:0.9rem;">No saved calculations yet. Use any calculator and your latest results will appear here automatically (stored privately in your browser).</p>`;
      } else {
        body.innerHTML = list
          .map(
            (item) => `
            <a class="history-item" href="${escapeHtml(item.href)}" style="text-decoration:none; display:block;">
              <div class="history-item-top">
                <span>${escapeHtml(item.tool)}</span>
                <span>${escapeHtml(item.time)}</span>
              </div>
              <div class="history-item-val">${escapeHtml(item.result)}</div>
              ${item.detail ? `<div class="history-item-detail">${escapeHtml(item.detail)}</div>` : ""}
            </a>`
          )
          .join("");
      }
    }

    // Homepage recent calculations strip
    const homeRecent = document.getElementById("recent-history-section");
    const homeGrid = document.getElementById("recent-history-grid");
    if (homeRecent && homeGrid) {
      if (list.length > 0) {
        homeRecent.style.display = "block";
        homeGrid.innerHTML = list
          .slice(0, 3)
          .map(
            (item) => `
            <a class="history-item" href="${escapeHtml(item.href)}" style="text-decoration:none; display:block;">
              <div class="history-item-top">
                <span>${escapeHtml(item.tool)}</span>
                <span>${escapeHtml(item.time)}</span>
              </div>
              <div class="history-item-val">${escapeHtml(item.result)}</div>
              ${item.detail ? `<div class="history-item-detail">${escapeHtml(item.detail)}</div>` : ""}
            </a>`
          )
          .join("");
      } else {
        homeRecent.style.display = "none";
      }
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectHeaderUtilsAndDrawer() {
    const headerInner = document.querySelector(".header-inner");
    const navToggle = document.querySelector(".nav-toggle");
    if (headerInner) {
      const right = document.createElement("div");
      right.className = "header-right";

      const histBtn = document.createElement("button");
      histBtn.type = "button";
      histBtn.className = "util-btn";
      histBtn.id = "qch-history-btn";
      histBtn.title = "View calculation history";
      histBtn.setAttribute("aria-label", "View calculation history");
      histBtn.innerHTML = `🕒 <span class="hide-mobile">History</span> <span class="history-badge" id="qch-history-count" style="display:none;">0</span>`;

      const themeBtn = document.createElement("button");
      themeBtn.type = "button";
      themeBtn.className = "util-btn";
      themeBtn.id = "qch-theme-btn";
      themeBtn.title = "Toggle dark / light mode";
      themeBtn.setAttribute("aria-label", "Toggle dark or light mode");
      themeBtn.innerHTML = document.documentElement.getAttribute("data-theme") === "dark" ? "☀" : "🌙";
      themeBtn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
        showToast(next === "dark" ? "Dark mode enabled" : "Light mode enabled");
      });

      right.appendChild(histBtn);
      right.appendChild(themeBtn);
      if (navToggle) right.appendChild(navToggle);
      headerInner.appendChild(right);

      // Drawer markup
      const backdrop = document.createElement("div");
      backdrop.className = "history-backdrop";
      backdrop.id = "qch-history-backdrop";

      const drawer = document.createElement("aside");
      drawer.className = "history-drawer";
      drawer.id = "qch-history-drawer";
      drawer.setAttribute("aria-label", "Calculation history");
      drawer.innerHTML = `
        <div class="history-drawer-header">
          <h3>Calculation History</h3>
          <button type="button" class="util-btn" id="qch-history-close" aria-label="Close history">✕</button>
        </div>
        <div class="history-drawer-body" id="qch-history-body"></div>
        <div class="history-drawer-footer">
          <span style="font-size:0.78rem; color:var(--text-light);">Saved locally only</span>
          <button type="button" class="btn btn-secondary btn-sm" id="qch-history-clear">Clear all</button>
        </div>
      `;

      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);

      const openDrawer = () => {
        updateHistoryUI();
        backdrop.classList.add("open");
        drawer.classList.add("open");
      };
      const closeDrawer = () => {
        backdrop.classList.remove("open");
        drawer.classList.remove("open");
      };

      histBtn.addEventListener("click", openDrawer);
      backdrop.addEventListener("click", closeDrawer);
      drawer.querySelector("#qch-history-close").addEventListener("click", closeDrawer);
      drawer.querySelector("#qch-history-clear").addEventListener("click", () => {
        saveHistoryList([]);
        updateHistoryUI();
        showToast("History cleared");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeDrawer();
      });
    }
    updateHistoryUI();
  }

  // Expose helper API to calculators.js
  window.QCH = {
    saveHistory,
    toast: showToast,
    copyText,
    printResult: () => window.print()
  };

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

      const isRealSlot = /^\d{6,}$/.test(slotId) && !/^000000/.test(slotId);

      if (isLive && !isRealSlot) {
        // Keep Auto Ads active without displaying placeholder boxes during Google review
        node.style.display = "none";
        return;
      }

      node.classList.add("ad-wrapper");
      node.innerHTML = `<span class="ad-label">Advertisement</span>`;

      if (isLive && isRealSlot) {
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

  function initHomeSearchAndFilters() {
    const input = document.getElementById("calc-search");
    const catCards = Array.from(document.querySelectorAll(".category-grid .cat-card"));
    const pills = Array.from(document.querySelectorAll(".filter-pills .pill-btn"));
    const cards = Array.from(document.querySelectorAll("#calc-grid .calc-card"));
    const empty = document.getElementById("search-empty");
    const bannerTitle = document.getElementById("active-cat-title");
    const showAllBtn = document.getElementById("show-all-cats-btn");
    const toolsSection = document.getElementById("tools-list-section");
    if (!cards.length) return;

    const catLabels = {
      all: "All Calculators (13 Tools)",
      finance: "Finance & Money Calculators",
      health: "Health & Fitness Calculators",
      math: "Math & Education Calculators",
      date: "Date & Time Calculators",
      utilities: "Daily Utility Calculators"
    };

    let activeCat = "all";

    function applyFilter(scrollToTools = false) {
      const q = input ? input.value.trim().toLowerCase() : "";
      let visible = 0;
      cards.forEach((card) => {
        const cat = (card.getAttribute("data-category") || "").toLowerCase();
        const text = card.textContent.toLowerCase();
        const matchCat = q ? true : (activeCat === "all" || cat === activeCat);
        const matchText = !q || text.includes(q);
        const show = matchCat && matchText;
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });

      catCards.forEach((c) => {
        c.classList.toggle("active", !q && (c.getAttribute("data-filter") || "").toLowerCase() === activeCat);
      });
      pills.forEach((p) => {
        p.classList.toggle("active", !q && (p.getAttribute("data-filter") || "").toLowerCase() === activeCat);
      });

      if (bannerTitle) {
        bannerTitle.textContent = q
          ? `Search results for "${input.value.trim()}" (${visible})`
          : (catLabels[activeCat] || "All Calculators");
      }
      if (showAllBtn) {
        showAllBtn.style.display = activeCat !== "all" || q ? "inline-flex" : "none";
      }
      if (empty) empty.style.display = visible === 0 ? "block" : "none";
      if (scrollToTools && toolsSection) {
        toolsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (input) {
      input.addEventListener("input", () => applyFilter(false));
      document.addEventListener("keydown", (e) => {
        if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) {
          e.preventDefault();
          input.focus();
        }
      });
    }

    catCards.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (input) input.value = "";
        activeCat = (btn.getAttribute("data-filter") || "all").toLowerCase();
        applyFilter(true);
      });
    });

    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        if (input) input.value = "";
        activeCat = (pill.getAttribute("data-filter") || "all").toLowerCase();
        applyFilter(false);
      });
    });

    if (showAllBtn) {
      showAllBtn.addEventListener("click", () => {
        if (input) input.value = "";
        activeCat = "all";
        applyFilter(false);
      });
    }

    applyFilter(false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    ensureBrandLogo();
    loadAdSenseScript();
    renderAdSlots();
    initHeaderToggle();
    injectHeaderUtilsAndDrawer();
    initTabs();
    fillDynamicSiteInfo();
    initHomeSearchAndFilters();
  });
})();
