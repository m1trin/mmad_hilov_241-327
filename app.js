/* Сайт проекта: корреляция, множественная регрессия, случайный лес, математическая и имитационная модели, прогноз. */
(function () {
  "use strict";

  const D = window.APP_DATA;
  const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const COLORS = {
    blue: "#1f4e79",
    blue2: "#2e6da4",
    blue3: "#7fa8c9",
    orange: "#c55a11",
    orangeLight: "rgba(197, 90, 17, 0.16)",
    gray: "#9aa7b5",
    grid: "#e6edf4",
    text: "#5b6675",
  };

  const nf = (value, digits = 2) => {
    const num = Number(value);
    if (!isFinite(num)) return "—";
    return num.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  const signed = (value, digits = 2) => (value >= 0 ? "+" : "−") + nf(Math.abs(value), digits);
  const pct = (value, digits = 2) => nf(value, digits) + " %";
  const pValue = (p) => (p < 0.0001 ? "<0,0001" : nf(p, 4));
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const monthLabel = (year, month) => `${MONTHS_SHORT[month - 1]} ${year}`;
  const dateLabel = (iso) => {
    const [y, m] = iso.split("-").map(Number);
    return monthLabel(y, m);
  };

  if (!D) {
    document.body.innerHTML = "<p style='padding:2rem'>Не удалось загрузить data.js</p>";
    return;
  }

  if (window.Chart) {
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    Chart.defaults.font.size = 11;
    Chart.defaults.color = COLORS.text;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.tooltip.backgroundColor = "rgba(23, 33, 43, 0.92)";
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.maintainAspectRatio = false;
  }
  const grid = { color: COLORS.grid, drawBorder: false };
  const zeroLinePlugin = {
    id: "zeroLine",
    afterDatasetsDraw(chart) {
      const yScale = chart.scales.y;
      if (!yScale) return;
      const y = yScale.getPixelForValue(0);
      const { ctx, chartArea } = chart;
      ctx.save();
      ctx.strokeStyle = "#8a97a8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartArea.left, y);
      ctx.lineTo(chartArea.right, y);
      ctx.stroke();
      ctx.restore();
    },
  };

  // ---------- Заполнение шапки ----------
  const full = D.best_full;
  const hddImp = D.random_forest.importance.find((x) => x.feature === "HDD");
  document.getElementById("heroR2").textContent = nf(full.r2, 4);
  document.getElementById("heroHdd").textContent = nf(hddImp.mdi * 100, 1) + " %";
  document.getElementById("heroFc").textContent = nf(D.forecast.annual[2].total, 1);
  document.getElementById("kpiFc").textContent = nf(D.forecast.annual[2].total, 1) + " ТВт·ч";
  document.getElementById("heroEquation").textContent =
    `E = ${nf(full.coefs[0].estimate, 4)} + ${nf(full.coefs[1].estimate, 6)}·HDD + ${nf(full.coefs[2].estimate, 6)}·CDD + ${nf(full.coefs[3].estimate, 6)}·t + ${nf(full.coefs[4].estimate, 4)}·D`;

  // ---------- Навигация ----------
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mainNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => mainNav.classList.remove("open")));

  // ---------- Описательная статистика ----------
  const desc = D.descriptive;
  const descItems = [
    {
      title: "Расход E, ТВт·ч",
      dl: [["Среднее", nf(desc.E.mean, 2)], ["Медиана", nf(desc.E.median, 2)], ["СКО", nf(desc.E.std, 2)],
           ["Минимум", nf(desc.E.min, 2)], ["Максимум", nf(desc.E.max, 2)]],
    },
    {
      title: "Температура T, °C",
      dl: [["Среднее", nf(desc.T.mean, 2)], ["СКО", nf(desc.T.std, 2)], ["Минимум", nf(desc.T.min, 2)],
           ["Максимум", nf(desc.T.max, 2)], ["Асимметрия", nf(desc.T.skew, 2)]],
    },
    {
      title: "HDD и CDD",
      dl: [["HDD среднее", nf(desc.HDD.mean, 1)], ["HDD максимум", nf(desc.HDD.max, 1)],
           ["CDD среднее", nf(desc.CDD.mean, 2)], ["CDD максимум", nf(desc.CDD.max, 1)],
           ["Эксцесс CDD", nf(desc.CDD.kurtosis, 1)]],
    },
    {
      title: "Корреляции",
      dl: [["r(E, HDD)", nf(D.correlation.matrix[0][1], 3)], ["r(E, CDD)", nf(D.correlation.matrix[0][2], 3)],
           ["r(E, t)", nf(D.correlation.matrix[0][3], 3)], ["r(E, D)", nf(D.correlation.matrix[0][4], 3)],
           ["r(HDD, CDD)", nf(D.factor_correlation.matrix[0][1], 3)]],
    },
    {
      title: "Сезонность",
      dl: [["Максимум", "114,2 ТВт·ч (зима)"], ["Минимум", "73,5 ТВт·ч (июнь)"],
           ["Коэф. вариации E", pct(desc.E.cv_pct, 1)], ["Асимметрия E", nf(desc.E.skew, 2)]],
    },
    {
      title: "2025 год",
      dl: [["Расход E", "1 149,47 ТВт·ч"], ["Средняя T", "7,10 °C"], ["Сумма HDD", "4 141 °C·сут."],
           ["Тест MAPE", pct(D.multiple.test.mape, 2)], ["Тест RMSE", nf(D.multiple.test.rmse, 3) + " ТВт·ч"]],
    },
  ];
  document.getElementById("descGrid").innerHTML = descItems
    .map((c) => `<div class="stat-card"><h4>${escapeHtml(c.title)}</h4><dl>${c.dl
      .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join("")}</dl></div>`)
    .join("");

  // ---------- Таблица исходных данных ----------
  const yearSelect = document.getElementById("yearFilter");
  const years = [...new Set(D.rows.map((r) => r.year))];
  years.forEach((y) => {
    const opt = document.createElement("option");
    opt.value = String(y); opt.textContent = String(y);
    yearSelect.appendChild(opt);
  });
  const dataTable = document.getElementById("dataTable");
  const dataSearch = document.getElementById("dataSearch");
  function renderDataTable() {
    const q = dataSearch.value.trim().toLowerCase();
    const y = yearSelect.value;
    const rows = D.rows.filter((r) => {
      if (y !== "all" && String(r.year) !== y) return false;
      if (!q) return true;
      return `${dateLabel(r.date)} ${r.year} ${MONTHS_SHORT[r.month - 1]} ${r.month}`.toLowerCase().includes(q);
    });
    dataTable.innerHTML = `
      <thead><tr><th>Месяц</th><th>T, °C</th><th>HDD</th><th>CDD</th><th>t</th><th>D</th><th>E, ТВт·ч</th><th>Расчёт</th><th>Остаток</th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${escapeHtml(dateLabel(r.date))}</td><td class="num">${nf(r.T, 2)}</td>
        <td class="num">${nf(r.HDD, 1)}</td><td class="num">${nf(r.CDD, 1)}</td>
        <td class="num">${r.t}</td><td class="num">${r.days}</td>
        <td class="num"><strong>${nf(r.E, 3)}</strong></td><td class="num">${nf(r.fitted, 3)}</td>
        <td class="num">${signed(r.resid, 3)}</td></tr>`).join("")}</tbody>`;
    document.getElementById("dataTableHint").textContent = `Показано ${rows.length} из ${D.rows.length} наблюдений.`;
  }
  dataSearch.addEventListener("input", renderDataTable);
  yearSelect.addEventListener("change", renderDataTable);
  renderDataTable();

  // ---------- График данных ----------
  let chartData = null;
  const chartDataCanvas = document.getElementById("chartData");
  function buildDataChart(tab) {
    if (chartData) chartData.destroy();
    const labels = D.rows.map((r) => dateLabel(r.date));
    if (tab === "dynamics") {
      chartData = new Chart(chartDataCanvas, {
        type: "line",
        data: {
          labels,
          datasets: [
            { label: "Расход E, ТВт·ч", data: D.rows.map((r) => r.E), borderColor: COLORS.blue, borderWidth: 2, pointRadius: 0, tension: 0.25, yAxisID: "y" },
            { label: "Температура T, °C", data: D.rows.map((r) => r.T), borderColor: COLORS.orange, borderWidth: 1.6, pointRadius: 0, tension: 0.25, yAxisID: "y1" },
          ],
        },
        options: {
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { position: "top", align: "end" }, tooltip: { callbacks: { title: (it) => labels[it[0].dataIndex] } } },
          scales: {
            x: { grid: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
            y: { grid, title: { display: true, text: "Расход, ТВт·ч" } },
            y1: { position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "Температура, °C" } },
          },
        },
      });
    } else {
      const pts = D.rows.map((r) => ({ x: r.T, y: r.E }));
      chartData = new Chart(chartDataCanvas, {
        type: "scatter",
        data: { datasets: [{ label: "Наблюдения", data: pts, backgroundColor: "rgba(31,78,121,0.55)", borderColor: COLORS.blue, pointRadius: 4 }] },
        options: {
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (it) => `T = ${nf(it.parsed.x, 2)} °C, E = ${nf(it.parsed.y, 2)} ТВт·ч` } } },
          scales: { x: { grid, title: { display: true, text: "Температура T, °C" } }, y: { grid, title: { display: true, text: "Расход E, ТВт·ч" } } },
        },
      });
    }
  }
  buildDataChart("dynamics");
  document.getElementById("dataTabs").addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-tab]");
    if (!btn) return;
    document.querySelectorAll("#dataTabs button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    buildDataChart(btn.dataset.tab);
  });

  // ---------- Корреляционная матрица и парный анализ ----------
  const corrLabels = ["E", "HDD", "CDD", "t", "D"];
  const cm = D.correlation.matrix;
  document.getElementById("corrTable").innerHTML = `
    <thead><tr><th>Показатель</th>${corrLabels.map((l) => `<th>${l}</th>`).join("")}</tr></thead>
    <tbody>${cm.map((row, i) => `<tr><td><strong>${corrLabels[i]}</strong></td>${row.map((v, j) => `<td class="num ${i === j ? "best" : ""}">${nf(v, 3)}</td>`).join("")}</tr>`).join("")}</tbody>`;

  const codes = ["X1", "X2", "X3", "X4"];
  const pairRows = [
    ["Фактор", ...codes.map((c) => `${c} — ${D.meta.factors[c].short}`)],
    ["Коэффициент корреляции r", ...codes.map((c) => nf(D.pairwise[c].r, 3))],
    ["Направление и теснота", ...codes.map((c) => `${D.pairwise[c].direction}, ${D.pairwise[c].strength}`)],
    ["t-статистика", ...codes.map((c) => nf(D.pairwise[c].t_obs, 2))],
    ["p-значение", ...codes.map((c) => pValue(D.pairwise[c].p))],
    ["D = r²·100, %", ...codes.map((c) => nf(D.pairwise[c].D_pct, 1))],
    ["Уравнение регрессии", ...codes.map((c) => D.pairwise[c].eq.replace(/\./g, ",").replace(/-/g, "−"))],
    ["Эластичность Э", ...codes.map((c) => nf(D.pairwise[c].elasticity, 3))],
  ];
  document.getElementById("pairTable").innerHTML = `
    <thead><tr>${pairRows[0].map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${pairRows.slice(1).map((row) => `<tr>${row.map((v, i) => `<td class="${i === 0 ? "" : "num"}">${i === 0 ? escapeHtml(v) : escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody>`;

  let chartPair = null;
  let currentFactor = "X1";
  function buildPairChart(code) {
    const p = D.pairwise[code];
    const f = p.feature;
    const pts = D.rows.map((r) => ({ x: r[f], y: r.E }));
    const xs = pts.map((q) => q.x);
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    const line = [{ x: xmin, y: p.A + p.B * xmin }, { x: xmax, y: p.A + p.B * xmax }];
    if (chartPair) chartPair.destroy();
    chartPair = new Chart(document.getElementById("chartPair"), {
      type: "scatter",
      data: {
        datasets: [
          { label: "Наблюдения", data: pts, backgroundColor: "rgba(31,78,121,0.55)", borderColor: COLORS.blue, pointRadius: 4 },
          { label: "Парная регрессия", data: line, type: "line", borderColor: COLORS.orange, borderWidth: 2.2, pointRadius: 0, fill: false },
        ],
      },
      options: {
        plugins: {
          legend: { position: "top", align: "end" },
          tooltip: { callbacks: { label: (it) => `${it.dataset.label}: X = ${nf(it.parsed.x, 2)}, E = ${nf(it.parsed.y, 2)}` } },
        },
        scales: { x: { grid, title: { display: true, text: `${D.meta.factors[code].short}, ${D.meta.factors[code].unit}` } }, y: { grid, title: { display: true, text: "E, ТВт·ч" } } },
      },
    });
    document.getElementById("pairHint").textContent =
      `${code} = ${p.short}: r = ${nf(p.r, 3)}, D = ${nf(p.D_pct, 1)} %, p = ${pValue(p.p)}. ${p.eq.replace(/\./g, ",")}; эластичность ${nf(p.elasticity, 3)}.`;
  }
  buildPairChart("X1");
  document.getElementById("factorTabs").addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-factor]");
    if (!btn) return;
    document.querySelectorAll("#factorTabs button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    buildPairChart(btn.dataset.factor);
  });

  // ---------- Множественная регрессия ----------
  document.getElementById("regEquation").textContent =
    `E = ${nf(full.coefs[0].estimate, 6).replace(".", ",")} + ${nf(full.coefs[1].estimate, 6).replace(".", ",")}·HDD + ${nf(full.coefs[2].estimate, 6).replace(".", ",")}·CDD + ${nf(full.coefs[3].estimate, 6).replace(".", ",")}·t + ${nf(full.coefs[4].estimate, 6).replace(".", ",")}·D`;

  document.getElementById("coefTable").innerHTML = `
    <thead><tr><th>Параметр</th><th>Оценка</th><th>Ст. ошибка</th><th>t</th><th>p</th><th>VIF</th></tr></thead>
    <tbody>${full.coefs.map((c) => `<tr>
      <td>${escapeHtml(c.name)}</td><td class="num"><strong>${nf(c.estimate, 6)}</strong></td>
      <td class="num">${nf(c.se, 6)}</td><td class="num">${nf(c.t, 2)}</td>
      <td class="num">${pValue(c.p)}</td>
      <td class="num">${c.vif === null || c.vif === undefined || isNaN(c.vif) ? "—" : nf(c.vif, 2)}</td></tr>`).join("")}</tbody>`;

  const diagItems = [
    [nf(full.r2, 4), "R²", ""], [nf(full.adj_r2, 4), "скорр. R²", ""],
    [nf(full.s, 3), "s, ТВт·ч", ""], [nf(full.rmse, 3), "RMSE, ТВт·ч", ""],
    [pct(full.mape, 2), "MAPE", ""], [nf(full.f, 1), "F-критерий", ""],
    [nf(full.dw, 3), "DW", "warn"], [nf(full.rho1, 3), "ρ₁ остатков", "warn"],
    [pValue(full.jb_p), "p (Жарк–Бера)", "warn"], [pValue(full.bp_p), "p (Брейш–Пэган)", ""],
    [nf(full.aic, 1), "AIC", ""], [nf(full.bic, 1), "BIC", ""],
  ];
  document.getElementById("diagGrid").innerHTML = diagItems
    .map(([val, label, cls]) => `<div class="diag-item ${cls}"><strong>${escapeHtml(val)}</strong><span>${escapeHtml(label)}</span></div>`).join("");

  const fitLabels = D.rows.map((r) => dateLabel(r.date));
  new Chart(document.getElementById("chartFit"), {
    type: "line",
    data: {
      labels: fitLabels,
      datasets: [
        { label: "Факт", data: D.rows.map((r) => r.E), borderColor: COLORS.blue, borderWidth: 2, pointRadius: 0, tension: 0.25 },
        { label: "Расчёт по регрессии", data: D.rows.map((r) => r.fitted), borderColor: COLORS.orange, borderWidth: 1.8, borderDash: [6, 4], pointRadius: 0, tension: 0.25 },
      ],
    },
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "top", align: "end" } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0 } }, y: { grid, title: { display: true, text: "ТВт·ч" } } },
    },
  });
  new Chart(document.getElementById("chartResiduals"), {
    type: "bar",
    data: {
      labels: fitLabels,
      datasets: [{ label: "Остаток, ТВт·ч", data: D.rows.map((r) => r.resid),
        backgroundColor: D.rows.map((r) => (r.resid >= 0 ? "rgba(31,78,121,0.72)" : "rgba(197,90,17,0.72)")), borderRadius: 2 }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0 } }, y: { grid, title: { display: true, text: "ТВт·ч" } } },
    },
    plugins: [zeroLinePlugin],
  });

  const stab = D.stability;
  const stabCoeffs = Object.fromEntries(stab.coefs.map((c) => [c.key, c]));
  const stabRows = [
    ["Число наблюдений n", String(full.n), String(stab.n), "−12"],
    ["R²", nf(full.r2, 4), nf(stab.r2, 4), signed(stab.r2 - full.r2, 4)],
    ["Скорректированный R²", nf(full.adj_r2, 4), nf(stab.adj_r2, 4), signed(stab.adj_r2 - full.adj_r2, 4)],
    ["HDD (β₁)", nf(full.coefs[1].estimate, 6), nf(stabCoeffs.HDD.estimate, 6), signed(stabCoeffs.HDD.estimate - full.coefs[1].estimate, 6)],
    ["CDD (β₂)", nf(full.coefs[2].estimate, 6), nf(stabCoeffs.CDD.estimate, 6), signed(stabCoeffs.CDD.estimate - full.coefs[2].estimate, 6)],
    ["t (β₃)", nf(full.coefs[3].estimate, 6), nf(stabCoeffs.t.estimate, 6), signed(stabCoeffs.t.estimate - full.coefs[3].estimate, 6)],
    ["D (β₄)", nf(full.coefs[4].estimate, 6), nf(stabCoeffs.Days.estimate, 6), signed(stabCoeffs.Days.estimate - full.coefs[4].estimate, 6)],
  ];
  document.getElementById("stabilityTable").innerHTML = `
    <thead><tr><th>Показатель</th><th>Полная выборка</th><th>Без 2020 г.</th><th>Разница</th></tr></thead>
    <tbody>${stabRows.map((r) => `<tr>${r.map((v, i) => `<td class="${i === 0 ? "" : "num"}">${escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody>`;

  // ---------- Случайный лес ----------
  const rf = D.random_forest;
  const rfRows = [
    ["R² (5-кратная CV)", nf(rf.cv.linear.r2, 3), nf(rf.cv.rf.r2, 3), signed(rf.cv.rf.r2 - rf.cv.linear.r2, 3)],
    ["MAE (CV), ТВт·ч", nf(rf.cv.linear.mae, 3), nf(rf.cv.rf.mae, 3), signed(rf.cv.rf.mae - rf.cv.linear.mae, 3)],
    ["RMSE (CV), ТВт·ч", nf(rf.cv.linear.rmse, 3), nf(rf.cv.rf.rmse, 3), signed(rf.cv.rf.rmse - rf.cv.linear.rmse, 3)],
    ["MAPE (CV), %", nf(rf.cv.linear.mape, 2), nf(rf.cv.rf.mape, 2), signed(rf.cv.rf.mape - rf.cv.linear.mape, 2)],
    ["R² на тесте 2025", nf(rf.holdout_2025.linear.r2_test, 3), nf(rf.holdout_2025.rf.r2_test, 3), signed(rf.holdout_2025.rf.r2_test - rf.holdout_2025.linear.r2_test, 3)],
    ["RMSE на тесте 2025, ТВт·ч", nf(rf.holdout_2025.linear.rmse, 3), nf(rf.holdout_2025.rf.rmse, 3), signed(rf.holdout_2025.rf.rmse - rf.holdout_2025.linear.rmse, 3)],
  ];
  document.getElementById("rfTable").innerHTML = `
    <thead><tr><th>Показатель</th><th>Линейная регрессия</th><th>Случайный лес</th><th>Разница</th></tr></thead>
    <tbody>${rfRows.map((r) => `<tr>${r.map((v, i) => `<td class="${i === 0 ? "" : "num"}">${escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody>`;

  const impSorted = [...rf.importance].sort((a, b) => b.mdi - a.mdi);
  document.getElementById("impTable").innerHTML = `
    <thead><tr><th>Фактор</th><th>MDI, %</th><th>Перестановочная, %</th><th>Ранг</th></tr></thead>
    <tbody>${impSorted.map((x, i) => {
      const code = Object.keys(D.meta.factors).find((k) => D.meta.factors[k].feature === x.feature);
      return `<tr><td>${code} — ${escapeHtml(x.feature)}</td><td class="num">${nf(x.mdi * 100, 2)}</td><td class="num">${nf(x.perm * 100, 2)}</td><td class="num">${i + 1}</td></tr>`;
    }).join("")}</tbody>`;

  new Chart(document.getElementById("chartRF"), {
    type: "bar",
    data: {
      labels: rf.importance.map((x) => `${x.short}`),
      datasets: [
        { label: "MDI, %", data: rf.importance.map((x) => x.mdi * 100), backgroundColor: "rgba(31,78,121,0.85)", borderRadius: 6 },
        { label: "Перестановочная, %", data: rf.importance.map((x) => x.perm * 100), backgroundColor: "rgba(197,90,17,0.78)", borderRadius: 6 },
      ],
    },
    options: {
      plugins: { legend: { position: "top", align: "end" } },
      scales: { x: { grid: { display: false } }, y: { grid, beginAtZero: true, title: { display: true, text: "Важность, %" } } },
    },
  });

  // ---------- Математическая модель: интерактивный слайдер HDD ----------
  const b1 = full.coefs[1].estimate;
  const monthly2028 = D.math_model.monthly_2028;
  const hddSlider = document.getElementById("hddSlider");
  const hddOut = document.getElementById("hddOut");
  const mathSaving = document.getElementById("mathSaving");
  const mathSavingPct = document.getElementById("mathSavingPct");
  const mathNew = document.getElementById("mathNew");
  const mathHdd = document.getElementById("mathHdd");
  let chartMath = null;

  function updateMathModel() {
    const red = parseFloat(hddSlider.value);
    hddOut.textContent = nf(red, 1) + " %";
    const rows = monthly2028.map((r) => {
      const hddNew = r.HDD_base * (1 - red / 100);
      const saving = b1 * (r.HDD_base - hddNew);
      return { month: r.month_label, hddBase: r.HDD_base, hddNew, eBase: r.E_base, saving, eNew: r.E_base - saving };
    });
    const savingTotal = rows.reduce((s, r) => s + r.saving, 0);
    const baseTotal = rows.reduce((s, r) => s + r.eBase, 0);
    const hddBase = rows.reduce((s, r) => s + r.hddBase, 0);
    const hddNew = rows.reduce((s, r) => s + r.hddNew, 0);
    mathSaving.textContent = nf(savingTotal, 2) + " ТВт·ч";
    mathSavingPct.textContent = nf((savingTotal / baseTotal) * 100, 2) + " %";
    mathNew.textContent = nf(baseTotal - savingTotal, 2) + " ТВт·ч";
    mathHdd.textContent = nf(hddNew, 1) + " °C·сут.";
    if (chartMath) chartMath.destroy();
    chartMath = new Chart(document.getElementById("chartMath"), {
      type: "bar",
      data: {
        labels: rows.map((r) => r.month),
        datasets: [
          { label: "Базовый расход, ТВт·ч", data: rows.map((r) => r.eBase), backgroundColor: "rgba(127,168,201,0.65)", borderRadius: 4 },
          { label: "Новый расход, ТВт·ч", data: rows.map((r) => r.eNew), backgroundColor: "rgba(197,90,17,0.72)", borderRadius: 4 },
        ],
      },
      options: {
        plugins: { legend: { position: "top", align: "end" }, tooltip: { callbacks: { afterBody: (items) => {
          const i = items[0].dataIndex;
          return `Экономия: ${nf(rows[i].saving, 2)} ТВт·ч`;
        } } } },
        scales: { x: { grid: { display: false } }, y: { grid, beginAtZero: false, title: { display: true, text: "ТВт·ч" } } },
      },
    });
  }
  hddSlider.addEventListener("input", updateMathModel);
  updateMathModel();

  const targetTable = document.getElementById("targetTable");
  const tgRows = ["2028", "2029", "2030"].map((year) => {
    const t = D.math_model.targets[year];
    return [year, nf(t.base, 2), nf(t.target_saving, 2), nf(t.hdd_reduction, 1), nf(t.hdd_reduction_pct, 2)];
  });
  targetTable.innerHTML = `
    <thead><tr><th>Год</th><th>Базовый расход, ТВт·ч</th><th>Целевая экономия, ТВт·ч</th><th>Требуемое снижение HDD, °C·сут.</th><th>Требуемое снижение HDD, %</th></tr></thead>
    <tbody>${tgRows.map((r) => `<tr>${r.map((v, i) => `<td class="${i === 0 ? "" : "num"}">${escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody>`;

  // ---------- Прогноз: таблицы, график и калькулятор месяца ----------
  const fcTable = document.getElementById("forecastTable");
  fcTable.innerHTML = `
    <thead><tr><th>Год</th><th>Прогноз, ТВт·ч</th><th>90%-й интервал имитации</th><th>К базе 2025, %</th><th>К пред. году, %</th><th>95%-й интервал регрессии</th></tr></thead>
    <tbody>${D.forecast.annual.map((a) => `<tr>
      <td><strong>${a.year}</strong></td><td class="num"><strong>${nf(a.total, 2)}</strong></td>
      <td class="num">${nf(a.sim_p05, 1)} – ${nf(a.sim_p95, 1)}</td>
      <td class="num pos">${signed(a.growth_2025_pct, 2)}</td>
      <td class="num ${a.growth_prev_pct >= 0 ? "pos" : "neg"}">${signed(a.growth_prev_pct, 2)}</td>
      <td class="num">${nf(a.lo95_sum, 1)} – ${nf(a.hi95_sum, 1)}</td></tr>`).join("")}</tbody>`;

  const sc = D.forecast.scenarios;
  document.getElementById("scenarioTable").innerHTML = `
    <thead><tr><th>Сценарий</th><th>2028</th><th>2029</th><th>2030</th></tr></thead>
    <tbody>
      <tr><td>Холодный (−1 °C)</td>${sc.cold.map((v) => `<td class="num">${nf(v, 2)}</td>`).join("")}</tr>
      <tr><td><strong>Базовый (климатическая норма)</strong></td>${sc.base.map((v) => `<td class="num"><strong>${nf(v, 2)}</strong></td>`).join("")}</tr>
      <tr><td>Тёплый (+1 °C)</td>${sc.warm.map((v) => `<td class="num">${nf(v, 2)}</td>`).join("")}</tr>
    </tbody>`;

  const sim = D.simulation.summary;
  const simRows = [
    ["Среднее", "mean", 2], ["Медиана", "median", 2], ["Стандартное отклонение", "std", 2],
    ["Минимум", "min", 2], ["Максимум", "max", 2], ["5%-й перцентиль (P05)", "p05", 2], ["95%-й перцентиль (P95)", "p95", 2],
  ];
  document.getElementById("simTable").innerHTML = `
    <thead><tr><th>Показатель</th><th>2028</th><th>2029</th><th>2030</th><th>За 3 года</th></tr></thead>
    <tbody>${simRows.map(([label, key, d]) => `<tr><td>${escapeHtml(label)}</td>${["2028", "2029", "2030", "total"].map((y) => `<td class="num">${nf(sim[y][key], d)}</td>`).join("")}</tr>`).join("")}
      <tr><td>Доля сценариев выше уровня 2025 г.</td><td class="num">100 %</td><td class="num">100 %</td><td class="num">100 %</td><td class="num">—</td></tr>
      <tr><td>Доля сценариев выше точечного прогноза</td>${["2028", "2029", "2030"].map((y) => `<td class="num">${nf(sim.prob_above_base[y] * 100, 1)} %</td>`).join("")}<td class="num">—</td></tr>
    </tbody>`;

  // График месячного прогноза (факт 2022–2025 + прогноз 2028–2030 с P05/P95)
  const labelsFc = [];
  const histData = [];
  for (let year = 2022; year <= 2025; year++) {
    for (let month = 1; month <= 12; month++) {
      labelsFc.push(monthLabel(year, month));
      const row = D.rows.find((r) => r.year === year && r.month === month);
      histData.push(row ? row.E : null);
    }
  }
  for (const m of D.forecast.monthly) {
    labelsFc.push(monthLabel(m.year, m.month));
  }
  const nHist = 48;
  const pad = new Array(nHist).fill(null);
  const fcPoint = [...pad, ...D.forecast.monthly.map((m) => m.E)];
  const fcP05 = [...pad, ...D.forecast.monthly.map((m) => m.sim_p05)];
  const fcP95 = [...pad, ...D.forecast.monthly.map((m) => m.sim_p95)];
  const histFull = [...histData, ...new Array(36).fill(null)];
  new Chart(document.getElementById("chartForecast"), {
    type: "line",
    data: {
      labels: labelsFc,
      datasets: [
        { label: "Факт 2022–2025", data: histFull, borderColor: COLORS.blue, borderWidth: 2, pointRadius: 0, tension: 0.25, spanGaps: false },
        { label: "P05 имитации", data: fcP05, borderColor: "rgba(197,90,17,0.55)", borderWidth: 1.2, borderDash: [5, 4], pointRadius: 0, tension: 0.2 },
        { label: "P95 имитации", data: fcP95, borderColor: "rgba(197,90,17,0.55)", borderWidth: 1.2, borderDash: [5, 4], pointRadius: 0, tension: 0.2 },
        { label: "Прогноз", data: fcPoint, borderColor: COLORS.orange, borderWidth: 2.4, pointRadius: 0, tension: 0.25 },
      ],
    },
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "top", align: "end" } },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0, autoSkip: true } }, y: { grid, title: { display: true, text: "ТВт·ч" } } },
    },
  });

  // Гистограмма 2030
  const hist = D.simulation.hist2030;
  const centers = hist.counts.map((_, i) => (hist.edges[i] + hist.edges[i + 1]) / 2);
  new Chart(document.getElementById("chartHist"), {
    type: "bar",
    data: {
      labels: centers.map((v) => nf(v, 0)),
      datasets: [{ label: "Число сценариев", data: hist.counts, backgroundColor: "rgba(127,168,201,0.78)", borderColor: COLORS.blue2, borderWidth: 0.8, borderRadius: 3 }],
    },
    options: {
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: (it) => `${nf(hist.edges[it[0].dataIndex], 0)}–${nf(hist.edges[it[0].dataIndex + 1], 0)} ТВт·ч`, label: (it) => `Сценариев: ${it.parsed.y}` } } },
      scales: { x: { grid: { display: false }, title: { display: true, text: "Годовой расход в 2030 г., ТВт·ч" }, ticks: { maxRotation: 0, maxTicksLimit: 8 } }, y: { grid, beginAtZero: true, title: { display: true, text: "Число сценариев" } } },
    },
  });

  // ---------- Калькулятор месяца ----------
  const calcMonth = document.getElementById("calcMonth");
  D.forecast.monthly.forEach((m, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = monthLabel(m.year, m.month);
    calcMonth.appendChild(opt);
  });
  const calcDT = document.getElementById("calcDT");
  const calcDTOut = document.getElementById("calcDTOut");
  function updateCalc() {
    const idx = parseInt(calcMonth.value, 10);
    const m = D.forecast.monthly[idx];
    const dT = parseFloat(calcDT.value);
    calcDTOut.textContent = signed(dT, 1) + " °C";
    const T = m.T_norm + dT;
    const hdd = Math.max(0, 18 - T) * m.Days;
    const cdd = Math.max(0, T - 20) * m.Days;
    const b = full.coefs.map((c) => c.estimate);
    const partHdd = b[1] * hdd;
    const partCdd = b[2] * cdd;
    const partT = b[3] * m.t;
    const partD = b[4] * m.Days;
    const E = b[0] + partHdd + partCdd + partT + partD;
    document.getElementById("calcBase").textContent = nf(m.E, 2);
    document.getElementById("calcAdj").textContent = nf(E, 2);
    document.getElementById("calcChange").textContent = signed(E - m.E, 2);
    document.getElementById("calcParts").innerHTML = `
      <div>β₀ = ${nf(b[0], 3)}</div>
      <div>β₁·HDD = ${nf(partHdd, 2)}</div>
      <div>β₂·CDD = ${nf(partCdd, 2)}</div>
      <div>β₃·t = ${nf(partT, 2)}</div>
      <div>β₄·D = ${nf(partD, 2)}</div>`;
    document.querySelectorAll(".scenario-presets .chip").forEach((chip) => {
      chip.classList.toggle("active", Math.abs(Number(chip.dataset.dt) - dT) < 1e-9);
    });
  }
  calcMonth.addEventListener("change", updateCalc);
  calcDT.addEventListener("input", updateCalc);
  document.querySelectorAll(".scenario-presets .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      calcDT.value = chip.dataset.dt;
      updateCalc();
    });
  });
  updateCalc();

  // ---------- Источники ----------
  document.getElementById("litList").innerHTML = D.literature.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  document.getElementById("sourceList").innerHTML = D.sources
    .map((s) => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.id)}. ${escapeHtml(s.title)}</a><small>${escapeHtml(s.note)}</small></li>`)
    .join("");

  // ---------- Проверка совпадения расчётов ----------
  if (new URLSearchParams(location.search).get("test") === "1") {
    const b = full.coefs.map((c) => c.estimate);
    let maxDiff = 0;
    for (const m of D.forecast.monthly) {
      const E = b[0] + b[1] * m.HDD + b[2] * m.CDD + b[3] * m.t + b[4] * m.Days;
      maxDiff = Math.max(maxDiff, Math.abs(E - m.E));
    }
    const pre = document.createElement("pre");
    pre.id = "testOutput";
    pre.textContent = JSON.stringify({ maxMonthlyDiff: maxDiff });
    document.body.appendChild(pre);
  }
})();
