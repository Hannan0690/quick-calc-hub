/**
 * Quick Calc Hub — Enhanced Interactive Calculator Engine
 * Includes live sliders, SVG donut/bar charts, real-time age ticker,
 * loan payoff accelerator, appliance presets, history logging & copy actions.
 */
(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function showError(id, msg) {
    const el = $(id);
    if (!el) return;
    if (!msg) {
      el.classList.add("hidden");
      el.textContent = "";
    } else {
      el.textContent = msg;
      el.classList.remove("hidden");
    }
  }

  function fmtMoney(amount, symbol) {
    const cur = symbol || "$";
    const num = Number(amount);
    if (!Number.isFinite(num)) return `${cur}0.00`;
    return `${cur}${num.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function fmtNum(val, decimals = 2) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "0";
    return num.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function saveHist(tool, result, detail) {
    if (window.QCH && typeof window.QCH.saveHistory === "function") {
      window.QCH.saveHistory({ tool, result, detail });
    }
  }

  function bindSlider(rangeId, inputId, labelId, fmtFn, onChange) {
    const range = $(rangeId);
    const input = $(inputId);
    const label = labelId ? $(labelId) : null;
    if (!range || !input) return;

    function syncLabel(val) {
      if (label && fmtFn) label.textContent = fmtFn(val);
    }

    range.addEventListener("input", () => {
      input.value = range.value;
      syncLabel(range.value);
      if (onChange) onChange();
    });

    input.addEventListener("input", () => {
      const v = parseFloat(input.value);
      if (Number.isFinite(v)) {
        const min = parseFloat(range.min);
        const max = parseFloat(range.max);
        range.value = String(Math.max(min, Math.min(max, v)));
        syncLabel(input.value);
      }
      if (onChange) onChange();
    });

    syncLabel(input.value);
  }

  function renderDonut(containerId, segments, centerTop, centerBottom) {
    const wrap = $(containerId);
    if (!wrap) return;
    const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0) || 1;
    const radius = 52;
    const circ = 2 * Math.PI * radius;
    let offset = 0;

    const circles = segments
      .map((s) => {
        const frac = Math.max(0, s.value) / total;
        const dash = frac * circ;
        const svgCircle = `<circle cx="70" cy="70" r="${radius}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"></circle>`;
        offset += dash;
        return svgCircle;
      })
      .join("");

    wrap.innerHTML = `
      <svg viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r="${radius}" fill="none" stroke="var(--surface-alt)" stroke-width="18"></circle>
        ${circles}
      </svg>
      <div class="donut-center">
        <span>${centerTop}</span>
        <strong>${centerBottom}</strong>
      </div>
    `;
  }

  function attachResultActions(boxId, getSummary) {
    const box = $(boxId);
    if (!box || box.querySelector(".result-actions")) return;
    const bar = document.createElement("div");
    bar.className = "result-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-secondary btn-sm";
    copyBtn.textContent = "📋 Copy Result";
    copyBtn.addEventListener("click", () => {
      if (window.QCH) window.QCH.copyText(getSummary(), "Copied to clipboard!");
    });

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "btn btn-secondary btn-sm";
    shareBtn.textContent = "🔗 Share";
    shareBtn.addEventListener("click", () => {
      const text = `${getSummary()}\nCalculated on ${window.location.href}`;
      if (navigator.share) {
        navigator.share({ title: document.title, text }).catch(() => {});
      } else if (window.QCH) {
        window.QCH.copyText(text, "Shareable summary copied!");
      }
    });

    const printBtn = document.createElement("button");
    printBtn.type = "button";
    printBtn.className = "btn btn-secondary btn-sm";
    printBtn.textContent = "🖨 Print / PDF";
    printBtn.addEventListener("click", () => window.print());

    bar.appendChild(copyBtn);
    bar.appendChild(shareBtn);
    bar.appendChild(printBtn);
    box.appendChild(bar);
  }

  /* ========================================================================
     1. BMI CALCULATOR
     ======================================================================== */
  function initBMI() {
    const form = $("bmi-form");
    if (!form) return;

    const unitSelect = $("bmi-unit");
    const metricFields = $("bmi-metric-fields");
    const imperialFields = $("bmi-imperial-fields");
    let lastSummary = "";

    function toggleUnits() {
      const isMetric = unitSelect.value === "metric";
      metricFields.style.display = isMetric ? "contents" : "none";
      imperialFields.style.display = isMetric ? "none" : "contents";
    }

    function calculate(recordHistory = false) {
      showError("bmi-error", "");
      let weightKg = 0;
      let heightM = 0;

      if (unitSelect.value === "metric") {
        weightKg = parseFloat($("bmi-weight-kg").value);
        const heightCm = parseFloat($("bmi-height-cm").value);
        if (!weightKg || weightKg <= 0 || !heightCm || heightCm <= 0) {
          if (recordHistory) showError("bmi-error", "Please enter valid positive values for weight (kg) and height (cm).");
          return;
        }
        heightM = heightCm / 100;
      } else {
        const weightLb = parseFloat($("bmi-weight-lb").value);
        const heightFt = parseFloat($("bmi-height-ft").value) || 0;
        const heightIn = parseFloat($("bmi-height-in").value) || 0;
        const totalIn = heightFt * 12 + heightIn;
        if (!weightLb || weightLb <= 0 || totalIn <= 0) {
          if (recordHistory) showError("bmi-error", "Please enter valid positive values for weight (lb) and height (ft/in).");
          return;
        }
        weightKg = weightLb * 0.45359237;
        heightM = totalIn * 0.0254;
      }

      const bmi = weightKg / (heightM * heightM);
      const minHealthyKg = 18.5 * heightM * heightM;
      const maxHealthyKg = 24.9 * heightM * heightM;

      let category = "Normal weight";
      let badgeClass = "status-good";
      let advice = "Your BMI is within the healthy adult range (18.5 – 24.9). Maintain balanced nutrition and regular physical activity.";

      if (bmi < 18.5) {
        category = "Underweight";
        badgeClass = "status-info";
        advice = "Your BMI is below 18.5. Consider speaking with a healthcare professional or nutritionist about healthy weight gain strategies.";
      } else if (bmi >= 25 && bmi < 30) {
        category = "Overweight";
        badgeClass = "status-warn";
        advice = "Your BMI is between 25.0 and 29.9. Modest adjustments to diet, sleep, and weekly exercise can help move toward a healthy range.";
      } else if (bmi >= 30) {
        category = "Obese";
        badgeClass = "status-bad";
        advice = "Your BMI is 30.0 or higher. Consulting a doctor can help you build a safe, personalized health plan.";
      }

      const markerPct = Math.max(0, Math.min(100, ((bmi - 12) / (40 - 12)) * 100));
      $("bmi-value").textContent = bmi.toFixed(1);
      const badge = $("bmi-category");
      badge.textContent = category;
      badge.className = `status-badge ${badgeClass}`;

      const rangeStr =
        unitSelect.value === "metric"
          ? `${minHealthyKg.toFixed(1)} – ${maxHealthyKg.toFixed(1)} kg`
          : `${(minHealthyKg / 0.45359237).toFixed(1)} – ${(maxHealthyKg / 0.45359237).toFixed(1)} lb`;

      $("bmi-healthy-range").textContent = rangeStr;
      $("bmi-ponderal").textContent = `${(weightKg / Math.pow(heightM, 3)).toFixed(1)} kg/m³`;
      $("bmi-height-m").textContent = `${heightM.toFixed(2)} m`;
      $("bmi-marker").style.left = `${markerPct}%`;
      $("bmi-advice").textContent = advice;
      $("bmi-result").classList.remove("hidden");

      lastSummary = `BMI: ${bmi.toFixed(1)} (${category}) | Healthy range: ${rangeStr}`;
      attachResultActions("bmi-result", () => lastSummary);

      if (recordHistory) {
        saveHist("BMI Calculator", `${bmi.toFixed(1)} (${category})`, `Healthy range: ${rangeStr}`);
      }
    }

    unitSelect.addEventListener("change", () => {
      toggleUnits();
      calculate(false);
    });

    bindSlider("bmi-weight-kg-range", "bmi-weight-kg", "bmi-weight-kg-lbl", (v) => `${v} kg`, () => calculate(false));
    bindSlider("bmi-height-cm-range", "bmi-height-cm", "bmi-height-cm-lbl", (v) => `${v} cm`, () => calculate(false));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      calculate(true);
    });

    $("bmi-reset")?.addEventListener("click", () => {
      form.reset();
      toggleUnits();
      showError("bmi-error", "");
      $("bmi-result").classList.add("hidden");
    });

    toggleUnits();
    calculate(false);
  }

  /* ========================================================================
     2. AGE CALCULATOR (+ LIVE TICKING COUNTER & MILESTONES)
     ======================================================================== */
  function initAge() {
    const form = $("age-form");
    if (!form) return;

    let tickerTimer = null;
    let lastSummary = "";
    const toDateInput = $("age-as-of");
    if (toDateInput && !toDateInput.value) {
      toDateInput.value = new Date().toISOString().slice(0, 10);
    }

    function updateTicker(dob) {
      const secEl = $("age-live-seconds");
      if (!secEl) return;
      const now = new Date();
      const totalSec = Math.max(0, Math.floor((now - dob) / 1000));
      secEl.textContent = totalSec.toLocaleString();
    }

    function calculate(recordHistory = false) {
      showError("age-error", "");
      const dobStr = $("age-dob").value;
      const asOfStr = $("age-as-of").value;
      if (!dobStr || !asOfStr) {
        if (recordHistory) showError("age-error", "Please select both your date of birth and the target date.");
        return;
      }

      const dob = new Date(dobStr + "T00:00:00");
      const asOf = new Date(asOfStr + "T00:00:00");
      if (dob > asOf) {
        showError("age-error", "Date of birth cannot be after the target date.");
        return;
      }

      let years = asOf.getFullYear() - dob.getFullYear();
      let months = asOf.getMonth() - dob.getMonth();
      let days = asOf.getDate() - dob.getDate();

      if (days < 0) {
        months -= 1;
        const prevMonth = new Date(asOf.getFullYear(), asOf.getMonth(), 0);
        days += prevMonth.getDate();
      }
      if (months < 0) {
        years -= 1;
        months += 12;
      }

      const totalDays = Math.floor((asOf - dob) / 86400000);
      const totalWeeks = Math.floor(totalDays / 7);
      const totalMonths = years * 12 + months;
      const totalHours = totalDays * 24;

      let nextBday = new Date(asOf.getFullYear(), dob.getMonth(), dob.getDate());
      if (nextBday < asOf) nextBday = new Date(asOf.getFullYear() + 1, dob.getMonth(), dob.getDate());
      const daysUntilBday = Math.round((nextBday - asOf) / 86400000);
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

      $("age-headline").textContent = `${years} years, ${months} months, ${days} days`;
      $("age-born-day").textContent = `Born on ${dayNames[dob.getDay()]}`;
      $("age-total-months").textContent = totalMonths.toLocaleString();
      $("age-total-weeks").textContent = totalWeeks.toLocaleString();
      $("age-total-days").textContent = totalDays.toLocaleString();
      $("age-total-hours").textContent = totalHours.toLocaleString();
      $("age-next-bday").textContent =
        daysUntilBday === 0 ? "Happy Birthday! 🎉" : `${daysUntilBday.toLocaleString()} day${daysUntilBday === 1 ? "" : "s"}`;
      $("age-next-date").textContent = nextBday.toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
      });

      // Fun milestones
      if ($("age-heartbeats")) $("age-heartbeats").textContent = `~${Math.round(totalDays * 100800).toLocaleString()}`;
      if ($("age-sleep-hrs")) $("age-sleep-hrs").textContent = `~${Math.round(totalHours / 3).toLocaleString()} hrs`;
      if ($("age-milestone-10k")) {
        const milestone = new Date(dob.getTime() + 10000 * 86400000);
        const diff = Math.round((milestone - asOf) / 86400000);
        $("age-milestone-10k").textContent =
          diff > 0
            ? `In ${diff.toLocaleString()} days (${milestone.toLocaleDateString()})`
            : `Passed (${milestone.toLocaleDateString()})`;
      }

      if (tickerTimer) clearInterval(tickerTimer);
      updateTicker(dob);
      tickerTimer = setInterval(() => updateTicker(dob), 1000);

      $("age-result").classList.remove("hidden");
      lastSummary = `Exact Age: ${years}y ${months}m ${days}d | Total Days: ${totalDays.toLocaleString()} | Born on ${dayNames[dob.getDay()]}`;
      attachResultActions("age-result", () => lastSummary);

      if (recordHistory) {
        saveHist("Age Calculator", `${years}y ${months}m ${days}d`, `Total days: ${totalDays.toLocaleString()}`);
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      calculate(true);
    });

    $("age-reset")?.addEventListener("click", () => {
      if (tickerTimer) clearInterval(tickerTimer);
      form.reset();
      if (toDateInput) toDateInput.value = new Date().toISOString().slice(0, 10);
      showError("age-error", "");
      $("age-result").classList.add("hidden");
    });

    calculate(false);
  }

  /* ========================================================================
     3. PERCENTAGE CALCULATOR
     ======================================================================== */
  function initPercentage() {
    const f1 = $("pct-form-1");
    if (f1) {
      let s1 = "";
      f1.addEventListener("submit", (e) => {
        e.preventDefault();
        const x = parseFloat($("pct1-x").value);
        const y = parseFloat($("pct1-y").value);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const res = (x / 100) * y;
        $("pct1-val").textContent = fmtNum(res, 2);
        $("pct1-explain").textContent = `${x}% of ${fmtNum(y, 2)} = (${x} ÷ 100) × ${fmtNum(y, 2)} = ${fmtNum(res, 2)}`;
        $("pct1-result").classList.remove("hidden");
        s1 = `${x}% of ${fmtNum(y, 2)} = ${fmtNum(res, 2)}`;
        attachResultActions("pct1-result", () => s1);
        saveHist("Percentage", fmtNum(res, 2), `${x}% of ${fmtNum(y, 2)}`);
      });
    }

    const f2 = $("pct-form-2");
    if (f2) {
      let s2 = "";
      f2.addEventListener("submit", (e) => {
        e.preventDefault();
        const x = parseFloat($("pct2-x").value);
        const y = parseFloat($("pct2-y").value);
        if (!Number.isFinite(x) || !Number.isFinite(y) || y === 0) {
          showError("pct2-error", "Please enter a non-zero denominator value.");
          return;
        }
        showError("pct2-error", "");
        const res = (x / y) * 100;
        $("pct2-val").textContent = `${fmtNum(res, 2)}%`;
        $("pct2-explain").textContent = `${fmtNum(x, 2)} ÷ ${fmtNum(y, 2)} × 100 = ${fmtNum(res, 2)}%`;
        $("pct2-result").classList.remove("hidden");
        s2 = `${fmtNum(x, 2)} is ${fmtNum(res, 2)}% of ${fmtNum(y, 2)}`;
        attachResultActions("pct2-result", () => s2);
        saveHist("Percentage", `${fmtNum(res, 2)}%`, `${fmtNum(x, 2)} of ${fmtNum(y, 2)}`);
      });
    }

    const f3 = $("pct-form-3");
    if (f3) {
      let s3 = "";
      f3.addEventListener("submit", (e) => {
        e.preventDefault();
        const oldVal = parseFloat($("pct3-old").value);
        const newVal = parseFloat($("pct3-new").value);
        if (!Number.isFinite(oldVal) || !Number.isFinite(newVal) || oldVal === 0) {
          showError("pct3-error", "Starting value must be a non-zero number.");
          return;
        }
        showError("pct3-error", "");
        const diff = newVal - oldVal;
        const pct = (diff / Math.abs(oldVal)) * 100;
        const dir = diff > 0 ? "Increase" : diff < 0 ? "Decrease" : "No Change";
        const badge = $("pct3-badge");
        badge.textContent = dir;
        badge.className = `status-badge ${diff > 0 ? "status-good" : diff < 0 ? "status-bad" : "status-info"}`;
        $("pct3-val").textContent = `${pct > 0 ? "+" : ""}${fmtNum(pct, 2)}%`;
        $("pct3-diff").textContent = `${diff > 0 ? "+" : ""}${fmtNum(diff, 2)}`;
        $("pct3-explain").textContent = `((${fmtNum(newVal, 2)} − ${fmtNum(oldVal, 2)}) ÷ |${fmtNum(oldVal, 2)}|) × 100 = ${fmtNum(pct, 2)}%`;
        $("pct3-result").classList.remove("hidden");
        s3 = `${dir}: ${pct > 0 ? "+" : ""}${fmtNum(pct, 2)}% (${fmtNum(oldVal, 2)} → ${fmtNum(newVal, 2)})`;
        attachResultActions("pct3-result", () => s3);
        saveHist("Percentage Change", `${pct > 0 ? "+" : ""}${fmtNum(pct, 2)}%`, `${fmtNum(oldVal, 2)} → ${fmtNum(newVal, 2)}`);
      });
    }

    const f4 = $("pct-form-4");
    if (f4) {
      let s4 = "";
      f4.addEventListener("submit", (e) => {
        e.preventDefault();
        const price = parseFloat($("pct4-price").value);
        const disc = parseFloat($("pct4-disc").value);
        const tax = parseFloat($("pct4-tax").value) || 0;
        if (!Number.isFinite(price) || price < 0 || !Number.isFinite(disc) || disc < 0) return;
        const savings = (price * disc) / 100;
        const afterDisc = price - savings;
        const taxAmt = (afterDisc * tax) / 100;
        const finalPrice = afterDisc + taxAmt;
        $("pct4-val").textContent = fmtMoney(finalPrice, "$");
        $("pct4-savings").textContent = fmtMoney(savings, "$");
        $("pct4-subtotal").textContent = fmtMoney(afterDisc, "$");
        $("pct4-tax-amt").textContent = fmtMoney(taxAmt, "$");
        $("pct4-result").classList.remove("hidden");
        s4 = `Final Price: ${fmtMoney(finalPrice, "$")} (Saved ${fmtMoney(savings, "$")} at ${disc}% off)`;
        attachResultActions("pct4-result", () => s4);
        saveHist("Discount", fmtMoney(finalPrice, "$"), `${disc}% off ${fmtMoney(price, "$")}`);
      });
    }
  }

  /* ========================================================================
     4. LOAN & EMI CALCULATOR (+ SLIDERS, DONUT & EXTRA PAYMENT ACCELERATOR)
     ======================================================================== */
  function initLoanEMI() {
    const form = $("emi-form");
    if (!form) return;

    let lastSummary = "";

    function simulateExtraPayment(principal, monthlyRate, emi, extraMonthly, maxMonths) {
      let bal = principal;
      let interest = 0;
      let m = 0;
      while (bal > 0.01 && m < maxMonths * 2) {
        m++;
        const intM = bal * monthlyRate;
        const pay = Math.min(bal + intM, emi + extraMonthly);
        bal -= pay - intM;
        interest += intM;
      }
      return { months: m, totalInterest: interest };
    }

    function calculate(recordHistory = false) {
      showError("emi-error", "");
      const cur = $("emi-currency").value;
      const principal = parseFloat($("emi-principal").value);
      const annualRate = parseFloat($("emi-rate").value);
      const tenureVal = parseFloat($("emi-tenure").value);
      const tenureUnit = $("emi-tenure-unit").value;
      const extra = parseFloat($("emi-extra")?.value) || 0;

      if (!principal || principal <= 0 || annualRate < 0 || !tenureVal || tenureVal <= 0) {
        if (recordHistory) showError("emi-error", "Please enter valid positive loan amount, interest rate (0 or higher), and tenure.");
        return;
      }

      const months = Math.round(tenureUnit === "years" ? tenureVal * 12 : tenureVal);
      const monthlyRate = annualRate / 12 / 100;
      const emi =
        monthlyRate === 0
          ? principal / months
          : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

      const totalPayment = emi * months;
      const totalInterest = totalPayment - principal;
      const principalPct = (principal / totalPayment) * 100;
      const interestPct = 100 - principalPct;

      $("emi-monthly").textContent = fmtMoney(emi, cur);
      $("emi-total-interest").textContent = fmtMoney(totalInterest, cur);
      $("emi-total-payment").textContent = fmtMoney(totalPayment, cur);
      $("emi-months-out").textContent = `${months} months`;

      renderDonut(
        "emi-donut",
        [
          { value: principal, color: "var(--primary)" },
          { value: totalInterest, color: "#f59e0b" }
        ],
        "Interest",
        `${interestPct.toFixed(1)}%`
      );

      $("emi-legend-principal").textContent = `Principal (${principalPct.toFixed(1)}%)`;
      $("emi-legend-interest").textContent = `Interest (${interestPct.toFixed(1)}%)`;

      const callout = $("emi-extra-callout");
      if (callout) {
        if (extra > 0) {
          const acc = simulateExtraPayment(principal, monthlyRate, emi, extra, months);
          const monthsSaved = Math.max(0, months - acc.months);
          const interestSaved = Math.max(0, totalInterest - acc.totalInterest);
          callout.style.display = "block";
          callout.textContent = `🚀 Adding ${fmtMoney(extra, cur)}/month pays off your loan ${monthsSaved} months faster and saves ${fmtMoney(interestSaved, cur)} in interest!`;
        } else {
          callout.style.display = "none";
        }
      }

      const tbody = $("emi-schedule-body");
      tbody.innerHTML = "";
      let balance = principal;
      let year = 1;
      let yearPrincipal = 0;
      let yearInterest = 0;
      for (let m = 1; m <= months; m++) {
        const interestForMonth = balance * monthlyRate;
        let principalForMonth = emi - interestForMonth;
        if (principalForMonth > balance) principalForMonth = balance;
        balance = Math.max(0, balance - principalForMonth);
        yearPrincipal += principalForMonth;
        yearInterest += interestForMonth;
        if (m % 12 === 0 || m === months) {
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td>Year ${year}</td>
            <td>${fmtMoney(yearPrincipal, cur)}</td>
            <td>${fmtMoney(yearInterest, cur)}</td>
            <td>${fmtMoney(yearPrincipal + yearInterest, cur)}</td>
            <td>${fmtMoney(balance, cur)}</td>
          `;
          tbody.appendChild(tr);
          year++;
          yearPrincipal = 0;
          yearInterest = 0;
        }
      }

      $("emi-result").classList.remove("hidden");
      lastSummary = `Monthly EMI: ${fmtMoney(emi, cur)} | Total Interest: ${fmtMoney(totalInterest, cur)} | Loan: ${fmtMoney(principal, cur)} @ ${annualRate}% for ${months} mo`;
      attachResultActions("emi-result", () => lastSummary);

      if (recordHistory) {
        saveHist("Loan & EMI", `${fmtMoney(emi, cur)}/mo`, `${fmtMoney(principal, cur)} @ ${annualRate}%`);
      }
    }

    bindSlider("emi-principal-range", "emi-principal", "emi-principal-lbl", (v) => Number(v).toLocaleString(), () => calculate(false));
    bindSlider("emi-rate-range", "emi-rate", "emi-rate-lbl", (v) => `${v}%`, () => calculate(false));
    $("emi-tenure")?.addEventListener("input", () => calculate(false));
    $("emi-tenure-unit")?.addEventListener("change", () => calculate(false));
    $("emi-currency")?.addEventListener("change", () => calculate(false));
    $("emi-extra")?.addEventListener("input", () => calculate(false));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      calculate(true);
    });

    $("emi-reset")?.addEventListener("click", () => {
      form.reset();
      showError("emi-error", "");
      $("emi-result").classList.add("hidden");
    });

    calculate(false);
  }

  /* ========================================================================
     5. SALARY & TAX CALCULATOR (+ DONUT & PAY FREQUENCY TABLE)
     ======================================================================== */
  function calcProgressiveUS2026(taxableIncome) {
    const brackets = [
      { limit: 12400, rate: 0.10 },
      { limit: 50400, rate: 0.12 },
      { limit: 105700, rate: 0.22 },
      { limit: 201775, rate: 0.24 },
      { limit: 256225, rate: 0.32 },
      { limit: 640600, rate: 0.35 },
      { limit: Infinity, rate: 0.37 }
    ];
    let tax = 0;
    let prev = 0;
    for (const b of brackets) {
      if (taxableIncome <= prev) break;
      tax += (Math.min(taxableIncome, b.limit) - prev) * b.rate;
      prev = b.limit;
    }
    return tax;
  }

  function initSalaryTax() {
    const form = $("tax-form");
    if (!form) return;

    const modeSelect = $("tax-mode");
    const customGroup = $("tax-custom-rate-group");
    const deductionGroup = $("tax-std-deduction-group");
    let lastSummary = "";

    function toggleMode() {
      const isCustom = modeSelect.value === "custom";
      customGroup.style.display = isCustom ? "flex" : "none";
      deductionGroup.style.display = isCustom ? "none" : "flex";
    }

    function calculate(recordHistory = false) {
      showError("tax-error", "");
      const cur = $("tax-currency").value;
      const rawIncome = parseFloat($("tax-income").value);
      const period = $("tax-period").value;
      const otherDeductionPct = parseFloat($("tax-other-pct").value) || 0;

      if (!rawIncome || rawIncome <= 0) {
        if (recordHistory) showError("tax-error", "Please enter a valid positive gross salary.");
        return;
      }

      const annualGross = period === "monthly" ? rawIncome * 12 : rawIncome;
      let annualTax = 0;

      if (modeSelect.value === "custom") {
        const rate = parseFloat($("tax-rate").value);
        if (!Number.isFinite(rate) || rate < 0 || rate > 80) {
          showError("tax-error", "Please enter a tax rate between 0% and 80%.");
          return;
        }
        annualTax = annualGross * (rate / 100);
      } else {
        const stdDeduction = parseFloat($("tax-std-deduction").value) || 0;
        annualTax = calcProgressiveUS2026(Math.max(0, annualGross - stdDeduction));
      }

      const otherDeductions = annualGross * (otherDeductionPct / 100);
      const annualNet = Math.max(0, annualGross - annualTax - otherDeductions);
      const effectiveRate = ((annualTax + otherDeductions) / annualGross) * 100;

      $("tax-monthly-net").textContent = fmtMoney(annualNet / 12, cur);
      $("tax-annual-net").textContent = fmtMoney(annualNet, cur);
      $("tax-annual-tax").textContent = fmtMoney(annualTax, cur);
      $("tax-other-out").textContent = fmtMoney(otherDeductions, cur);
      $("tax-effective-rate").textContent = `${effectiveRate.toFixed(1)}% total deducted`;
      $("tax-annual-gross").textContent = fmtMoney(annualGross, cur);

      renderDonut(
        "tax-donut",
        [
          { value: annualNet, color: "var(--success)" },
          { value: annualTax, color: "#f59e0b" },
          { value: otherDeductions, color: "var(--primary)" }
        ],
        "Take-Home",
        `${((annualNet / annualGross) * 100).toFixed(0)}%`
      );

      const freqBody = $("tax-freq-body");
      if (freqBody) {
        const rows = [
          ["Annual", 1],
          ["Monthly", 12],
          ["Bi-Weekly (26/yr)", 26],
          ["Weekly (52/yr)", 52],
          ["Hourly (2,080 hrs/yr)", 2080]
        ];
        freqBody.innerHTML = rows
          .map(
            ([label, div]) => `
            <tr>
              <td>${label}</td>
              <td>${fmtMoney(annualGross / div, cur)}</td>
              <td>${fmtMoney((annualTax + otherDeductions) / div, cur)}</td>
              <td><strong>${fmtMoney(annualNet / div, cur)}</strong></td>
            </tr>`
          )
          .join("");
      }

      $("tax-result").classList.remove("hidden");
      lastSummary = `Take-Home: ${fmtMoney(annualNet / 12, cur)}/mo (${fmtMoney(annualNet, cur)}/yr) | Gross: ${fmtMoney(annualGross, cur)}/yr | Deducted: ${effectiveRate.toFixed(1)}%`;
      attachResultActions("tax-result", () => lastSummary);

      if (recordHistory) {
        saveHist("Salary & Tax", `${fmtMoney(annualNet / 12, cur)}/mo net`, `Gross: ${fmtMoney(annualGross, cur)}/yr`);
      }
    }

    modeSelect.addEventListener("change", () => {
      toggleMode();
      calculate(false);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      calculate(true);
    });

    $("tax-reset")?.addEventListener("click", () => {
      form.reset();
      toggleMode();
      showError("tax-error", "");
      $("tax-result").classList.add("hidden");
    });

    toggleMode();
    calculate(false);
  }

  /* ========================================================================
     6. ELECTRICITY BILL CALCULATOR (+ PRESET CHIPS & LIVE BAR CHART)
     ======================================================================== */
  function initElectricity() {
    const quickForm = $("elec-quick-form");
    if (quickForm) {
      let sQuick = "";
      quickForm.addEventListener("submit", (e) => {
        e.preventDefault();
        showError("elec-error", "");
        const cur = $("elec-currency").value;
        const kwh = parseFloat($("elec-kwh").value);
        const rate = parseFloat($("elec-rate").value);
        const fixed = parseFloat($("elec-fixed").value) || 0;
        const taxPct = parseFloat($("elec-tax").value) || 0;

        if (!Number.isFinite(kwh) || kwh < 0 || !Number.isFinite(rate) || rate < 0) {
          showError("elec-error", "Please enter valid non-negative numbers for units (kWh) and rate.");
          return;
        }

        const energyCost = kwh * rate;
        const subtotal = energyCost + fixed;
        const taxAmt = subtotal * (taxPct / 100);
        const total = subtotal + taxAmt;

        $("elec-total").textContent = fmtMoney(total, cur);
        $("elec-energy-cost").textContent = fmtMoney(energyCost, cur);
        $("elec-fixed-out").textContent = fmtMoney(fixed, cur);
        $("elec-tax-out").textContent = fmtMoney(taxAmt, cur);
        $("elec-daily-avg").textContent = fmtMoney(total / 30, cur);
        $("elec-result").classList.remove("hidden");

        sQuick = `Electricity Bill: ${fmtMoney(total, cur)} (${kwh} kWh @ ${cur}${rate}/kWh)`;
        attachResultActions("elec-result", () => sQuick);
        saveHist("Electricity Bill", fmtMoney(total, cur), `${kwh} kWh`);
      });
    }

    const list = $("appliance-list");
    const addBtn = $("add-appliance-btn");
    const calcAppBtn = $("calc-appliances-btn");
    if (!list || !addBtn || !calcAppBtn) return;

    let sApp = "";

    function createRow(name = "", watts = 100, hours = 4, qty = 1) {
      const row = document.createElement("div");
      row.className = "appliance-row";
      row.innerHTML = `
        <input type="text" class="app-name" placeholder="Appliance name" value="${name}" aria-label="Appliance name" />
        <input type="number" class="app-watts" placeholder="Watts" min="0" step="1" value="${watts}" aria-label="Watts" />
        <input type="number" class="app-hours" placeholder="Hrs/day" min="0" max="24" step="0.25" value="${hours}" aria-label="Hours per day" />
        <input type="number" class="app-qty" placeholder="Qty" min="1" step="1" value="${qty}" aria-label="Quantity" />
        <button type="button" class="btn-icon" title="Remove appliance" aria-label="Remove appliance">×</button>
      `;
      row.querySelector(".btn-icon").addEventListener("click", () => row.remove());
      list.appendChild(row);
    }

    createRow("Air Conditioner (1.5 Ton)", 1500, 6, 1);
    createRow("Refrigerator", 200, 12, 1);
    createRow("Ceiling Fan", 75, 10, 3);
    createRow("LED Bulbs", 12, 6, 6);
    createRow("TV / Monitor", 100, 4, 1);

    addBtn.addEventListener("click", () => createRow("", 100, 2, 1));

    // One-click preset chips
    document.querySelectorAll("[data-preset-appliance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [name, watts, hours] = btn.getAttribute("data-preset-appliance").split("|");
        createRow(name, Number(watts), Number(hours), 1);
        if (window.QCH) window.QCH.toast(`Added ${name}`);
      });
    });

    calcAppBtn.addEventListener("click", () => {
      const cur = $("app-currency").value;
      const rate = parseFloat($("app-rate").value) || 0;
      const days = parseFloat($("app-days").value) || 30;
      const rows = list.querySelectorAll(".appliance-row");

      let dailyKwh = 0;
      const items = [];
      const breakdownBody = $("app-breakdown-body");
      breakdownBody.innerHTML = "";

      rows.forEach((row) => {
        const name = row.querySelector(".app-name").value.trim() || "Appliance";
        const watts = parseFloat(row.querySelector(".app-watts").value) || 0;
        const hours = parseFloat(row.querySelector(".app-hours").value) || 0;
        const qty = parseFloat(row.querySelector(".app-qty").value) || 0;
        const kwhDay = (watts * hours * qty) / 1000;
        const kwhPeriod = kwhDay * days;
        const costPeriod = kwhPeriod * rate;
        dailyKwh += kwhDay;
        items.push({ name, watts, qty, hours, kwhPeriod, costPeriod });
      });

      items.sort((a, b) => b.costPeriod - a.costPeriod);
      const maxCost = (items[0] && items[0].costPeriod) || 1;

      items.forEach((it) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${it.name}</td>
          <td>${it.watts} W × ${it.qty}</td>
          <td>${it.hours} hrs/day</td>
          <td>${it.kwhPeriod.toFixed(1)} kWh</td>
          <td>${fmtMoney(it.costPeriod, cur)}</td>
        `;
        breakdownBody.appendChild(tr);
      });

      const chart = $("app-bar-chart");
      if (chart) {
        chart.innerHTML = items
          .slice(0, 8)
          .map(
            (it) => `
            <div class="bar-chart-row">
              <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${it.name}</span>
              <div class="bar-chart-track"><div class="bar-chart-fill" style="width:${Math.max(2, (it.costPeriod / maxCost) * 100).toFixed(1)}%;"></div></div>
              <strong style="text-align:right;">${fmtMoney(it.costPeriod, cur)}</strong>
            </div>`
          )
          .join("");
      }

      const periodKwh = dailyKwh * days;
      const periodCost = periodKwh * rate;

      $("app-total-cost").textContent = fmtMoney(periodCost, cur);
      $("app-daily-kwh").textContent = `${dailyKwh.toFixed(2)} kWh/day`;
      $("app-monthly-kwh").textContent = `${periodKwh.toFixed(1)} kWh`;
      $("app-annual-est").textContent = fmtMoney(dailyKwh * 365 * rate, cur);
      $("app-result").classList.remove("hidden");

      sApp = `Appliance Estimate: ${fmtMoney(periodCost, cur)} for ${days} days (${periodKwh.toFixed(1)} kWh)`;
      attachResultActions("app-result", () => sApp);
      saveHist("Electricity (Appliances)", fmtMoney(periodCost, cur), `${periodKwh.toFixed(1)} kWh / ${days}d`);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBMI();
    initAge();
    initPercentage();
    initLoanEMI();
    initSalaryTax();
    initElectricity();
  });
})();
