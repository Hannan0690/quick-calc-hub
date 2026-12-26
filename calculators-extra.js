/**
 * Quick Calc Hub — Extended Calculators (7 New Tools)
 * Compound Interest, Mortgage, Calorie & BMR, GPA, Fuel Cost, Unit Converter, Tip & Split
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

  function fmtMoney(amount, symbol = "$") {
    const num = Number(amount);
    if (!Number.isFinite(num)) return `${symbol}0.00`;
    return `${symbol}${num.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function saveHist(tool, result, detail) {
    if (window.QCH && typeof window.QCH.saveHistory === "function") {
      window.QCH.saveHistory({ tool, result, detail });
    }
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
        const svgCircle = `<circle cx="70" cy="70" r="${radius}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"></circle>`;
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

  function attachActions(boxId, getSummary) {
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

  function bindSlider(rangeId, inputId, labelId, fmtFn, onChange) {
    const range = $(rangeId);
    const input = $(inputId);
    const label = labelId ? $(labelId) : null;
    if (!range || !input) return;

    const syncLabel = (v) => { if (label && fmtFn) label.textContent = fmtFn(v); };
    range.addEventListener("input", () => {
      input.value = range.value;
      syncLabel(range.value);
      if (onChange) onChange();
    });
    input.addEventListener("input", () => {
      const v = parseFloat(input.value);
      if (Number.isFinite(v)) {
        range.value = String(Math.max(parseFloat(range.min), Math.min(parseFloat(range.max), v)));
        syncLabel(input.value);
      }
      if (onChange) onChange();
    });
    syncLabel(input.value);
  }

  /* ========================================================================
     1. COMPOUND INTEREST & SAVINGS CALCULATOR
     ======================================================================== */
  function initCompoundInterest() {
    const form = $("ci-form");
    if (!form) return;
    let summary = "";

    function calculate(recordHistory = false) {
      showError("ci-error", "");
      const cur = $("ci-currency").value;
      const initial = parseFloat($("ci-initial").value) || 0;
      const monthly = parseFloat($("ci-monthly").value) || 0;
      const rate = parseFloat($("ci-rate").value);
      const years = parseInt($("ci-years").value, 10);
      const compPerYr = parseInt($("ci-freq").value, 10) || 12;

      if (initial < 0 || monthly < 0 || !Number.isFinite(rate) || rate < 0 || !years || years < 1) {
        if (recordHistory) showError("ci-error", "Please enter valid non-negative amounts, rate, and at least 1 year.");
        return;
      }

      const monthlyRate = Math.pow(1 + (rate / 100) / compPerYr, compPerYr / 12) - 1;
      let balance = initial;
      let contributed = initial;
      const tbody = $("ci-schedule-body");
      if (tbody) tbody.innerHTML = "";

      for (let y = 1; y <= years; y++) {
        for (let m = 1; m <= 12; m++) {
          balance = balance * (1 + monthlyRate) + monthly;
          contributed += monthly;
        }
        if (tbody) {
          const interestEarned = balance - contributed;
          const tr = document.createElement("tr");
          tr.innerHTML = `
            <td>Year ${y}</td>
            <td>${fmtMoney(contributed, cur)}</td>
            <td>${fmtMoney(interestEarned, cur)}</td>
            <td><strong>${fmtMoney(balance, cur)}</strong></td>
          `;
          tbody.appendChild(tr);
        }
      }

      const totalInterest = Math.max(0, balance - contributed);
      const interestPct = balance > 0 ? (totalInterest / balance) * 100 : 0;

      $("ci-total").textContent = fmtMoney(balance, cur);
      $("ci-contributed").textContent = fmtMoney(contributed, cur);
      $("ci-interest").textContent = fmtMoney(totalInterest, cur);
      $("ci-growth-pct").textContent = contributed > 0 ? `${((totalInterest / contributed) * 100).toFixed(0)}% gain` : "—";

      renderDonut(
        "ci-donut",
        [
          { value: contributed, color: "var(--primary)" },
          { value: totalInterest, color: "var(--success)" }
        ],
        "Interest",
        `${interestPct.toFixed(0)}%`
      );

      $("ci-result").classList.remove("hidden");
      summary = `Future Value: ${fmtMoney(balance, cur)} | Contributed: ${fmtMoney(contributed, cur)} | Interest Earned: ${fmtMoney(totalInterest, cur)} (${years} yrs @ ${rate}%)`;
      attachActions("ci-result", () => summary);
      if (recordHistory) saveHist("Compound Interest", fmtMoney(balance, cur), `${years} yrs @ ${rate}%`);
    }

    bindSlider("ci-rate-range", "ci-rate", "ci-rate-lbl", (v) => `${v}%`, () => calculate(false));
    bindSlider("ci-years-range", "ci-years", "ci-years-lbl", (v) => `${v} yrs`, () => calculate(false));
    ["ci-currency", "ci-initial", "ci-monthly", "ci-freq"].forEach((id) => {
      $(id)?.addEventListener("input", () => calculate(false));
      $(id)?.addEventListener("change", () => calculate(false));
    });

    form.addEventListener("submit", (e) => { e.preventDefault(); calculate(true); });
    calculate(false);
  }

  /* ========================================================================
     2. MORTGAGE CALCULATOR
     ======================================================================== */
  function initMortgage() {
    const form = $("mtg-form");
    if (!form) return;
    let summary = "";

    function calculate(recordHistory = false) {
      showError("mtg-error", "");
      const cur = $("mtg-currency").value;
      const price = parseFloat($("mtg-price").value);
      const downPct = parseFloat($("mtg-down-pct").value) || 0;
      const rate = parseFloat($("mtg-rate").value);
      const years = parseInt($("mtg-years").value, 10);
      const annualTax = parseFloat($("mtg-tax").value) || 0;
      const annualIns = parseFloat($("mtg-ins").value) || 0;
      const monthlyHoa = parseFloat($("mtg-hoa").value) || 0;

      if (!price || price <= 0 || downPct < 0 || downPct >= 100 || rate < 0 || !years || years < 1) {
        if (recordHistory) showError("mtg-error", "Please enter valid home price, down payment (<100%), rate, and loan term.");
        return;
      }

      const downPayment = price * (downPct / 100);
      const loanAmount = price - downPayment;
      const months = years * 12;
      const r = rate / 12 / 100;
      const monthlyPI = r === 0 ? loanAmount / months : (loanAmount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
      const monthlyTax = annualTax / 12;
      const monthlyIns = annualIns / 12;
      const totalMonthly = monthlyPI + monthlyTax + monthlyIns + monthlyHoa;
      const totalInterest = monthlyPI * months - loanAmount;

      $("mtg-monthly-total").textContent = fmtMoney(totalMonthly, cur);
      $("mtg-pi").textContent = fmtMoney(monthlyPI, cur);
      $("mtg-loan-amt").textContent = fmtMoney(loanAmount, cur);
      $("mtg-down-amt").textContent = fmtMoney(downPayment, cur);
      $("mtg-total-interest").textContent = fmtMoney(totalInterest, cur);
      $("mtg-tax-mo").textContent = fmtMoney(monthlyTax + monthlyIns + monthlyHoa, cur);

      renderDonut(
        "mtg-donut",
        [
          { value: monthlyPI, color: "var(--primary)" },
          { value: monthlyTax, color: "#f59e0b" },
          { value: monthlyIns, color: "var(--success)" },
          { value: monthlyHoa, color: "var(--accent)" }
        ],
        "P & I",
        `${((monthlyPI / totalMonthly) * 100).toFixed(0)}%`
      );

      $("mtg-result").classList.remove("hidden");
      summary = `Total Monthly: ${fmtMoney(totalMonthly, cur)} (P&I: ${fmtMoney(monthlyPI, cur)}) | Loan: ${fmtMoney(loanAmount, cur)} @ ${rate}% for ${years} yrs`;
      attachActions("mtg-result", () => summary);
      if (recordHistory) saveHist("Mortgage", `${fmtMoney(totalMonthly, cur)}/mo`, `${fmtMoney(price, cur)} home @ ${rate}%`);
    }

    bindSlider("mtg-down-range", "mtg-down-pct", "mtg-down-lbl", (v) => `${v}%`, () => calculate(false));
    bindSlider("mtg-rate-range", "mtg-rate", "mtg-rate-lbl", (v) => `${v}%`, () => calculate(false));
    ["mtg-currency", "mtg-price", "mtg-years", "mtg-tax", "mtg-ins", "mtg-hoa"].forEach((id) => {
      $(id)?.addEventListener("input", () => calculate(false));
      $(id)?.addEventListener("change", () => calculate(false));
    });

    form.addEventListener("submit", (e) => { e.preventDefault(); calculate(true); });
    calculate(false);
  }

  /* ========================================================================
     3. CALORIE & BMR (TDEE) CALCULATOR
     ======================================================================== */
  function initCalorieBMR() {
    const form = $("cal-form");
    if (!form) return;
    let summary = "";

    function calculate(recordHistory = false) {
      showError("cal-error", "");
      const sex = $("cal-sex").value;
      const age = parseFloat($("cal-age").value);
      const weightKg = parseFloat($("cal-weight").value);
      const heightCm = parseFloat($("cal-height").value);
      const activity = parseFloat($("cal-activity").value);

      if (!age || age < 10 || !weightKg || weightKg <= 0 || !heightCm || heightCm <= 0) {
        if (recordHistory) showError("cal-error", "Please enter valid age (10+), weight (kg), and height (cm).");
        return;
      }

      // Mifflin-St Jeor Equation
      const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
      const tdee = bmr * activity;
      const mildLoss = Math.max(1200, tdee - 250);
      const weightLoss = Math.max(1200, tdee - 500);
      const mildGain = tdee + 250;
      const weightGain = tdee + 500;

      // Balanced macro split (30% P / 40% C / 30% F)
      const proteinG = Math.round((tdee * 0.3) / 4);
      const carbsG = Math.round((tdee * 0.4) / 4);
      const fatG = Math.round((tdee * 0.3) / 9);

      $("cal-tdee").textContent = `${Math.round(tdee).toLocaleString()} kcal/day`;
      $("cal-bmr").textContent = `${Math.round(bmr).toLocaleString()} kcal`;
      $("cal-loss").textContent = `${Math.round(weightLoss).toLocaleString()} kcal`;
      $("cal-mild-loss").textContent = `${Math.round(mildLoss).toLocaleString()} kcal`;
      $("cal-mild-gain").textContent = `${Math.round(mildGain).toLocaleString()} kcal`;
      $("cal-gain").textContent = `${Math.round(weightGain).toLocaleString()} kcal`;
      $("cal-protein").textContent = `${proteinG} g/day`;
      $("cal-carbs").textContent = `${carbsG} g/day`;
      $("cal-fat").textContent = `${fatG} g/day`;

      $("cal-result").classList.remove("hidden");
      summary = `Maintenance (TDEE): ${Math.round(tdee)} kcal/day | BMR: ${Math.round(bmr)} kcal | Loss (-0.5kg/wk): ${Math.round(weightLoss)} kcal/day`;
      attachActions("cal-result", () => summary);
      if (recordHistory) saveHist("Calorie & BMR", `${Math.round(tdee).toLocaleString()} kcal/day`, `BMR: ${Math.round(bmr)} kcal`);
    }

    form.addEventListener("submit", (e) => { e.preventDefault(); calculate(true); });
    ["cal-sex", "cal-age", "cal-weight", "cal-height", "cal-activity"].forEach((id) => {
      $(id)?.addEventListener("input", () => calculate(false));
      $(id)?.addEventListener("change", () => calculate(false));
    });
    calculate(false);
  }

  /* ========================================================================
     4. GPA / GRADE CALCULATOR
     ======================================================================== */
  function initGPA() {
    const list = $("gpa-list");
    const addBtn = $("gpa-add-btn");
    const calcBtn = $("gpa-calc-btn");
    if (!list || !addBtn || !calcBtn) return;

    const gradeMap = {
      "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7,
      "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0
    };
    let summary = "";

    function createRow(name = "", credits = 3, grade = "A") {
      const row = document.createElement("div");
      row.className = "gpa-row";
      const opts = Object.keys(gradeMap)
        .map((g) => `<option value="${g}" ${g === grade ? "selected" : ""}>${g} (${gradeMap[g].toFixed(1)})</option>`)
        .join("");
      row.innerHTML = `
        <input type="text" class="gpa-course" placeholder="Course name" value="${name}" aria-label="Course name" />
        <input type="number" class="gpa-credits" min="0.5" max="12" step="0.5" value="${credits}" aria-label="Credit hours" />
        <select class="gpa-grade" aria-label="Letter grade">${opts}</select>
        <button type="button" class="btn-icon" title="Remove course" aria-label="Remove course">×</button>
      `;
      row.querySelector(".btn-icon").addEventListener("click", () => { row.remove(); calculate(false); });
      row.querySelectorAll("input, select").forEach((el) => {
        el.addEventListener("input", () => calculate(false));
        el.addEventListener("change", () => calculate(false));
      });
      list.appendChild(row);
    }

    function calculate(recordHistory = false) {
      let totalCredits = 0;
      let totalPoints = 0;
      let courseCount = 0;

      list.querySelectorAll(".gpa-row").forEach((row) => {
        const cr = parseFloat(row.querySelector(".gpa-credits").value) || 0;
        const gr = gradeMap[row.querySelector(".gpa-grade").value];
        if (cr > 0 && typeof gr === "number") {
          totalCredits += cr;
          totalPoints += cr * gr;
          courseCount++;
        }
      });

      const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
      let standing = "Good Standing";
      let badgeCls = "status-good";
      if (gpa >= 3.7) { standing = "Dean's List / Honors"; badgeCls = "status-good"; }
      else if (gpa >= 3.0) { standing = "Very Good"; badgeCls = "status-info"; }
      else if (gpa >= 2.0) { standing = "Satisfactory"; badgeCls = "status-warn"; }
      else { standing = "Academic Warning"; badgeCls = "status-bad"; }

      $("gpa-value").textContent = gpa.toFixed(2);
      const badge = $("gpa-standing");
      badge.textContent = standing;
      badge.className = `status-badge ${badgeCls}`;
      $("gpa-credits-out").textContent = totalCredits.toFixed(1);
      $("gpa-points-out").textContent = totalPoints.toFixed(2);
      $("gpa-courses-out").textContent = String(courseCount);
      $("gpa-result").classList.remove("hidden");

      summary = `Semester GPA: ${gpa.toFixed(2)} / 4.00 (${standing}) | ${totalCredits.toFixed(1)} credits`;
      attachActions("gpa-result", () => summary);
      if (recordHistory) saveHist("GPA Calculator", `${gpa.toFixed(2)} / 4.00`, `${courseCount} courses • ${totalCredits.toFixed(1)} credits`);
    }

    createRow("Mathematics", 4, "A");
    createRow("English Literature", 3, "B+");
    createRow("Computer Science", 4, "A-");
    createRow("History", 3, "B");

    addBtn.addEventListener("click", () => { createRow("", 3, "B"); calculate(false); });
    calcBtn.addEventListener("click", () => calculate(true));
    calculate(false);
  }

  /* ========================================================================
     5. FUEL COST & ROAD TRIP CALCULATOR
     ======================================================================== */
  function initFuelCost() {
    const form = $("fuel-form");
    if (!form) return;
    let summary = "";

    function calculate(recordHistory = false) {
      showError("fuel-error", "");
      const cur = $("fuel-currency").value;
      const distRaw = parseFloat($("fuel-distance").value);
      const effRaw = parseFloat($("fuel-eff").value);
      const price = parseFloat($("fuel-price").value);
      const people = Math.max(1, parseInt($("fuel-people").value, 10) || 1);
      const roundTrip = $("fuel-roundtrip").checked;
      const unitLabel = $("fuel-unit").value === "metric" ? "L" : "gal";
      const distLabel = $("fuel-unit").value === "metric" ? "km" : "mi";

      if (!distRaw || distRaw <= 0 || !effRaw || effRaw <= 0 || !Number.isFinite(price) || price < 0) {
        if (recordHistory) showError("fuel-error", "Please enter valid positive distance, efficiency, and fuel price.");
        return;
      }

      const totalDist = roundTrip ? distRaw * 2 : distRaw;
      const fuelNeeded = totalDist / effRaw;
      const totalCost = fuelNeeded * price;
      const perPerson = totalCost / people;
      const costPerDist = totalCost / totalDist;

      $("fuel-total-cost").textContent = fmtMoney(totalCost, cur);
      $("fuel-needed").textContent = `${fuelNeeded.toFixed(1)} ${unitLabel}`;
      $("fuel-per-person").textContent = fmtMoney(perPerson, cur);
      $("fuel-per-dist").textContent = `${fmtMoney(costPerDist, cur)}/${distLabel}`;
      $("fuel-total-dist").textContent = `${totalDist.toLocaleString()} ${distLabel}`;

      $("fuel-result").classList.remove("hidden");
      summary = `Trip Fuel Cost: ${fmtMoney(totalCost, cur)} (${fuelNeeded.toFixed(1)} ${unitLabel} for ${totalDist} ${distLabel}) | Split (${people}): ${fmtMoney(perPerson, cur)} each`;
      attachActions("fuel-result", () => summary);
      if (recordHistory) saveHist("Fuel Cost", fmtMoney(totalCost, cur), `${totalDist} ${distLabel} • ${fuelNeeded.toFixed(1)} ${unitLabel}`);
    }

    form.addEventListener("submit", (e) => { e.preventDefault(); calculate(true); });
    ["fuel-currency", "fuel-distance", "fuel-eff", "fuel-price", "fuel-people", "fuel-unit", "fuel-roundtrip"].forEach((id) => {
      $(id)?.addEventListener("input", () => calculate(false));
      $(id)?.addEventListener("change", () => calculate(false));
    });
    calculate(false);
  }

  /* ========================================================================
     6. UNIT CONVERTER (Length, Weight, Temp, Speed, Area, Data)
     ======================================================================== */
  function initUnitConverter() {
    const catSelect = $("uc-category");
    const fromSelect = $("uc-from");
    const toSelect = $("uc-to");
    const valInput = $("uc-value");
    const swapBtn = $("uc-swap-btn");
    if (!catSelect || !fromSelect || !toSelect || !valInput) return;

    const units = {
      length: {
        "Meters (m)": 1, "Kilometers (km)": 1000, "Centimeters (cm)": 0.01,
        "Millimeters (mm)": 0.001, "Miles (mi)": 1609.344, "Yards (yd)": 0.9144,
        "Feet (ft)": 0.3048, "Inches (in)": 0.0254
      },
      weight: {
        "Kilograms (kg)": 1, "Grams (g)": 0.001, "Milligrams (mg)": 0.000001,
        "Pounds (lb)": 0.45359237, "Ounces (oz)": 0.0283495231, "Metric Tons (t)": 1000
      },
      speed: {
        "km/h": 1, "mph": 1.609344, "m/s": 3.6, "Knots": 1.852
      },
      area: {
        "Square Meters (m²)": 1, "Square Feet (ft²)": 0.092903, "Acres": 4046.856,
        "Hectares": 10000, "Square Kilometers (km²)": 1000000
      },
      data: {
        "Bytes (B)": 1, "Kilobytes (KB)": 1024, "Megabytes (MB)": 1048576,
        "Gigabytes (GB)": 1073741824, "Terabytes (TB)": 1099511627776
      },
      temperature: {
        "Celsius (°C)": "c", "Fahrenheit (°F)": "f", "Kelvin (K)": "k"
      }
    };

    let summary = "";

    function populateUnits() {
      const cat = catSelect.value;
      const keys = Object.keys(units[cat]);
      fromSelect.innerHTML = keys.map((k) => `<option value="${k}">${k}</option>`).join("");
      toSelect.innerHTML = keys.map((k, i) => `<option value="${k}" ${i === 1 ? "selected" : ""}>${k}</option>`).join("");
      if (cat === "length") { fromSelect.value = "Kilometers (km)"; toSelect.value = "Miles (mi)"; }
      if (cat === "weight") { fromSelect.value = "Kilograms (kg)"; toSelect.value = "Pounds (lb)"; }
      if (cat === "temperature") { fromSelect.value = "Celsius (°C)"; toSelect.value = "Fahrenheit (°F)"; }
      convert();
    }

    function convert() {
      const cat = catSelect.value;
      const v = parseFloat(valInput.value);
      const from = fromSelect.value;
      const to = toSelect.value;
      if (!Number.isFinite(v)) { $("uc-output").textContent = "—"; return; }

      let out = v;
      if (cat === "temperature") {
        const f = units.temperature[from];
        const t = units.temperature[to];
        let c = v;
        if (f === "f") c = ((v - 32) * 5) / 9;
        if (f === "k") c = v - 273.15;
        if (t === "c") out = c;
        if (t === "f") out = (c * 9) / 5 + 32;
        if (t === "k") out = c + 273.15;
      } else {
        const base = v * units[cat][from];
        out = base / units[cat][to];
      }

      const formatted = Math.abs(out) < 0.0001 && out !== 0 ? out.toExponential(4) : out.toLocaleString(undefined, { maximumFractionDigits: 6 });
      $("uc-output").textContent = `${formatted}`;
      $("uc-formula").textContent = `${v.toLocaleString()} ${from} = ${formatted} ${to}`;
      summary = `${v} ${from} = ${formatted} ${to}`;
      attachActions("uc-result", () => summary);
    }

    catSelect.addEventListener("change", populateUnits);
    fromSelect.addEventListener("change", convert);
    toSelect.addEventListener("change", convert);
    valInput.addEventListener("input", convert);
    swapBtn?.addEventListener("click", () => {
      const tmp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = tmp;
      convert();
    });
    $("uc-save-btn")?.addEventListener("click", () => {
      saveHist("Unit Converter", summary, catSelect.value.toUpperCase());
      if (window.QCH) window.QCH.toast("Saved to history!");
    });

    populateUnits();
  }

  /* ========================================================================
     7. TIP & BILL SPLIT CALCULATOR
     ======================================================================== */
  function initTipSplit() {
    const form = $("tip-form");
    if (!form) return;
    let summary = "";

    function calculate(recordHistory = false) {
      const cur = $("tip-currency").value;
      const bill = parseFloat($("tip-bill").value) || 0;
      const tipPct = parseFloat($("tip-pct").value) || 0;
      const people = Math.max(1, parseInt($("tip-people").value, 10) || 1);

      const tipTotal = bill * (tipPct / 100);
      const grandTotal = bill + tipTotal;
      const perPerson = grandTotal / people;
      const tipPerPerson = tipTotal / people;

      $("tip-per-person").textContent = fmtMoney(perPerson, cur);
      $("tip-total-amt").textContent = fmtMoney(tipTotal, cur);
      $("tip-grand-total").textContent = fmtMoney(grandTotal, cur);
      $("tip-each-tip").textContent = fmtMoney(tipPerPerson, cur);
      $("tip-result").classList.remove("hidden");

      summary = `Each Person Pays: ${fmtMoney(perPerson, cur)} | Total Bill: ${fmtMoney(grandTotal, cur)} (${tipPct}% tip, split ${people} ways)`;
      attachActions("tip-result", () => summary);
      if (recordHistory) saveHist("Tip & Split", `${fmtMoney(perPerson, cur)}/person`, `${tipPct}% tip • ${people} people`);
    }

    bindSlider("tip-pct-range", "tip-pct", "tip-pct-lbl", (v) => `${v}%`, () => calculate(false));
    document.querySelectorAll("[data-tip-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-tip-preset");
        $("tip-pct").value = val;
        if ($("tip-pct-range")) $("tip-pct-range").value = val;
        if ($("tip-pct-lbl")) $("tip-pct-lbl").textContent = `${val}%`;
        calculate(false);
      });
    });
    ["tip-currency", "tip-bill", "tip-people"].forEach((id) => {
      $(id)?.addEventListener("input", () => calculate(false));
      $(id)?.addEventListener("change", () => calculate(false));
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); calculate(true); });
    calculate(false);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initCompoundInterest();
    initMortgage();
    initCalorieBMR();
    initGPA();
    initFuelCost();
    initUnitConverter();
    initTipSplit();
  });
})();
