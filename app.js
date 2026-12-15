/* Сайт проекта: визуализация данных, моделей, имитации и интерактивный прогноз. */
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

  // ---------- Форматирование ----------
  const nf = (value, digits = 2) => {
    const num = Number(value);
    if (!isFinite(num)) return "—";
    return num.toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  const nfInt = (value) => Math.round(Number(value)).toLocaleString("ru-RU");
  const signed = (value, digits = 2) => (value >= 0 ? "+" : "−") + nf(Math.abs(value), digits);
  const pct = (value, digits = 2) => nf(value, digits) + " %";
  const monthLabel = (year, month, short = true) => `${(short ? MONTHS_SHORT : ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"])[month - 1]} ${year}`;
  const dateLabel = (iso) => {
    const [y, m] = iso.split("-").map(Number);
    return monthLabel(y, m, true);
  };
  const pValue = (p) => (p < 0.0001 ? "<0,0001" : nf(p, 4));
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  if (!D) {
    document.body.innerHTML = "<p style='padding:2rem'>Не удалось загрузить data.js</p>";
    return;
  }

  // ---------- Chart.js: базовые настройки ----------
  if (window.Chart) {
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    Chart.defaults.font.size = 11;
    Chart.defaults.color = COLORS.text;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.tooltip.backgroundColor = "rgba(23, 33, 43, 0.92)";
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.titleFont = { weight: "700" };
    Chart.defaults.maintainAspectRatio = false;
  }
  const grid = { color: COLORS.grid, drawBorder: false };
  const valueLabelsPlugin = {
    id: "valueLabels",
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      const data = chart.data.datasets[0].data;
      ctx.save();
      ctx.font = "600 10px " + getComputedStyle(document.body).fontFamily;
      ctx.fillStyle = "#44546a";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      meta.data.forEach((bar, i) => {
        const v = data[i];
        if (v === null || v === undefined) return;
        ctx.fillText(nf(v, chart.$labelDigits === undefined ? 2 : chart.$labelDigits), bar.x, bar.y - 4);
      });
      ctx.restore();
    },
  };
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

  // ---------- Заполнение шапки / KPI ----------
  document.getElementById("heroR2").textContent = nf(D.best_full.r2, 4);
  document.getElementById("heroMape").textContent = pct(D.best_full.mape, 2);
  document.getElementById("heroFc").textContent = nf(D.forecast.annual[2].total, 1);
  document.getElementById("kpiFc").textContent = nf(D.forecast.annual[2].total, 1) + " ТВт·ч";

  // ---------- Навигация (мобильная) ----------
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mainNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => mainNav.classList.remove("open")));

  // ---------- Описательная статистика ----------
  const descGrid = document.getElementById("descGrid");
  const descVars = [
    ["E", "Расход E, ТВт·ч", 3],
    ["T", "Температура T, °C", 2],
    ["HDD", "HDD, °C·сут.", 2],
    ["CDD", "CDD, °C·сут.", 2],
    ["t", "Тренд t", 0],
    ["D", "Длина месяца D", 0],
  ];
  // показатели по E, T, HDD, CDD + корреляции + доли
  const extraCards = [
    {
      title: "Корреляции",
      dl: [
        ["r(E, T)", nf(D.correlation.matrix[0][1], 3)],
        ["r(E, HDD)", nf(D.correlation.matrix[0][2], 3)],
        ["r(E, CDD)", nf(D.correlation.matrix[0][3], 3)],
        ["r(HDD, CDD)", nf(D.correlation.matrix[2][3], 3)],
      ],
    },
    {
      title: "Сезонность",
      dl: [
        ["Максимум", "114,2 ТВт·ч (январь)"],
        ["Минимум", "73,5 ТВт·ч (июнь)"],
        ["Коэф. вариации E", pct(D.descriptive.E.cv_pct, 1)],
        ["Асимметрия E", nf(D.descriptive.E.skew, 2)],
      ],
    },
    {
      title: "2025 год",
      dl: [
        ["Расход E", "1 149,5 ТВт·ч"],
        ["Средняя T", "7,10 °C"],
        ["Сумма HDD", "4 141 °C·сут."],
        ["Сумма CDD", "73,1 °C·сут."],
      ],
    },
  ];
  const descItems = [
    {
      title: "Расход E, ТВт·ч",
      dl: [
        ["Среднее", nf(D.descriptive.E.mean, 2)],
        ["Медиана", nf(D.descriptive.E.median, 2)],
        ["СКО", nf(D.descriptive.E.std, 2)],
        ["Минимум", nf(D.descriptive.E.min, 2)],
        ["Максимум", nf(D.descriptive.E.max, 2)],
      ],
    },
    {
      title: "Температура T, °C",
      dl: [
        ["Среднее", nf(D.descriptive.T.mean, 2)],
        ["СКО", nf(D.descriptive.T.std, 2)],
        ["Минимум", nf(D.descriptive.T.min, 2)],
        ["Максимум", nf(D.descriptive.T.max, 2)],
        ["Асимметрия", nf(D.descriptive.T.skew, 2)],
      ],
    },
    {
      title: "HDD и CDD",
      dl: [
        ["HDD среднее", nf(D.descriptive.HDD.mean, 1)],
        ["HDD максимум", nf(D.descriptive.HDD.max, 1)],
        ["CDD среднее", nf(D.descriptive.CDD.mean, 2)],
        ["CDD максимум", nf(D.descriptive.CDD.max, 1)],
        ["Эксцесс CDD", nf(D.descriptive.CDD.kurtosis, 1)],
      ],
    },
    ...extraCards,
  ];
  descGrid.innerHTML = descItems
    .map(
      (c) =>
        `<div class="stat-card"><h4>${escapeHtml(c.title)}</h4><dl>${c.dl
          .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
          .join("")}</dl></div>`
    )
    .join("");

  // ---------- Таблица исходных данных ----------
  const yearSelect = document.getElementById("yearFilter");
  const years = [...new Set(D.rows.map((r) => r.year))];
  years.forEach((y) => {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = String(y);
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
      const hay = `${dateLabel(r.date)} ${r.year} ${MONTHS_SHORT[r.month - 1]} ${r.month}`.toLowerCase();
      return hay.includes(q);
    });
    dataTable.innerHTML = `
      <thead><tr><th>Месяц</th><th>T, °C</th><th>HDD</th><th>CDD</th><th>E, ТВт·ч</th><th>t</th><th>Дней</th></tr></thead>
      <tbody>${rows
        .map(
          (r) => `<tr>
            <td>${escapeHtml(dateLabel(r.date))}</td>
            <td class="num">${nf(r.T, 2)}</td>
            <td class="num">${nf(r.HDD, 1)}</td>
            <td class="num">${nf(r.CDD, 1)}</td>
            <td class="num"><strong>${nf(r.E, 3)}</strong></td>
            <td class="num">${r.t}</td>
            <td class="num">${r.days}</td>
          </tr>`
        )
        .join("")}</tbody>`;
    const hint = document.getElementById("dataTableHint");
    if (hint) hint.textContent = `Показано ${rows.length} из ${D.rows.length} наблюдений.`;
  }
  dataSearch.addEventListener("input", renderDataTable);
  yearSelect.addEventListener("change", renderDataTable);
  renderDataTable();

  // ---------- График данных: динамика / рассеяние ----------
  const chartDataCanvas = document.getElementById("chartData");
  let chartData = null;
  const dataChartTitle = document.getElementById("dataChartTitle");
  function solve3(A, b) {
    // A — 3x3, b — вектор
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < 3; col++) {
      let pivot = col;
      for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      [M[col], M[pivot]] = [M[pivot], M[col]];
      const div = M[col][col] || 1e-12;
      for (let c = col; c < 4; c++) M[col][c] /= div;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        for (let c = col; c < 4; c++) M[r][c] -= factor * M[col][c];
      }
    }
    return M.map((row) => row[3]);
  }
  function fitQuadratic(points) {
    let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, T0 = 0, T1 = 0, T2 = 0;
    points.forEach(({ x, y }) => {
      S0 += 1; S1 += x; S2 += x * x; S3 += x ** 3; S4 += x ** 4;
      T0 += y; T1 += x * y; T2 += x * x * y;
    });
    return solve3([[S0, S1, S2], [S1, S2, S3], [S2, S3, S4]], [T0, T1, T2]);
  }
  function buildDataChart(tab) {
    if (chartData) chartData.destroy();
    const labels = D.rows.map((r) => dateLabel(r.date));
    const commonOptions = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "top", align: "end" },
        tooltip: {
          callbacks: {
            title: (items) => (items.length ? labels[items[0].dataIndex] : ""),
            label: (item) => `${item.dataset.label}: ${nf(item.parsed.y, 2)}${item.dataset.yAxisID === "y1" ? " °C" : " ТВт·ч"}`,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
        y: { grid, title: { display: true, text: "Расход, ТВт·ч" } },
      },
    };
    if (tab === "dynamics") {
      dataChartTitle.textContent = "Динамика E и T, 2019–2025";
      chartData = new Chart(chartDataCanvas, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Расход E, ТВт·ч",
              data: D.rows.map((r) => r.E),
              borderColor: COLORS.blue,
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.25,
              yAxisID: "y",
            },
            {
              label: "Температура T, °C",
              data: D.rows.map((r) => r.T),
              borderColor: COLORS.orange,
              backgroundColor: "transparent",
              borderWidth: 1.6,
              pointRadius: 0,
              tension: 0.25,
              yAxisID: "y1",
            },
          ],
        },
        options: {
          ...commonOptions,
          scales: {
            x: commonOptions.scales.x,
            y: commonOptions.scales.y,
            y1: {
              position: "right",
              grid: { drawOnChartArea: false },
              title: { display: true, text: "Температура, °C" },
            },
          },
        },
      });
    } else {
      dataChartTitle.textContent = "Расход E и температура T";
      const pts = D.rows.map((r) => ({ x: r.T, y: r.E }));
      const coef = fitQuadratic(pts);
      const xs = [];
      const minX = Math.min(...pts.map((p) => p.x));
      const maxX = Math.max(...pts.map((p) => p.x));
      for (let i = 0; i <= 80; i++) {
        const x = minX + ((maxX - minX) * i) / 80;
        xs.push({ x, y: coef[0] + coef[1] * x + coef[2] * x * x });
      }
      chartData = new Chart(chartDataCanvas, {
        type: "scatter",
        data: {
          datasets: [
            {
              label: "Наблюдения",
              data: pts,
              backgroundColor: "rgba(31, 78, 121, 0.55)",
              borderColor: "rgba(31, 78, 121, 0.85)",
              pointRadius: 4,
              pointHoverRadius: 6,
            },
            {
              label: "Квадратичная аппроксимация",
              data: xs,
              type: "line",
              borderColor: COLORS.orange,
              borderWidth: 2.4,
              pointRadius: 0,
              tension: 0.2,
              fill: false,
            },
          ],
        },
        options: {
          ...commonOptions,
          interaction: { mode: "nearest", intersect: true },
          plugins: {
            legend: { position: "top", align: "end" },
            tooltip: {
              callbacks: {
                label: (item) => `${item.dataset.label}: T = ${nf(item.parsed.x, 2)} °C, E = ${nf(item.parsed.y, 2)} ТВт·ч`,
              },
            },
          },
          scales: {
            x: { grid, title: { display: true, text: "Температура T, °C" } },
            y: { grid, title: { display: true, text: "Расход E, ТВт·ч" } },
          },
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

  // ---------- Модели: карточки ----------
  const modelInfo = {
    M1: { desc: "Парная линейная регрессия: простая база для сравнения." },
    M2: { desc: "Квадратичный член учитывает нелинейность, но не различает отопление и охлаждение." },
    M3: { desc: "Градусо-сутки раздельно описывают холод и жару, без тренда и календаря." },
    M4: { desc: "Квадратичная зависимость + линейный тренд и длина месяца." },
    M5: { desc: "Градусо-сутки + тренд + длина месяца. Лучшая модель по всем критериям." },
  };
  document.getElementById("modelsGrid").innerHTML = Object.keys(D.models)
    .map((id) => {
      const m = D.models[id];
      return `<article class="model-card ${id === D.best_id ? "best" : ""}">
        <span class="badge">${id === D.best_id ? "Лучшая" : id}</span>
        <h3>${escapeHtml(m.name)}</h3>
        <div class="model-formula">${escapeHtml(m.formula.replace(/\*/g, "·").replace(/²/g, "²"))}</div>
        <p>${escapeHtml(modelInfo[id].desc)}</p>
      </article>`;
    })
    .join("");

  // ---------- Сводная таблица ошибок ----------
  const modelIds = ["M1", "M2", "M3", "M4", "M5"];
  const comparisonRows = [
    ["Число параметров k", (m) => String(m.train.k), 0],
    ["R² (обучение)", (m) => nf(m.train.r2, 4), 4],
    ["Скорректированный R²", (m) => nf(m.train.adj_r2, 4), 4],
    ["RMSE (обучение), ТВт·ч", (m) => nf(m.train.rmse, 3), 3],
    ["MAE (обучение), ТВт·ч", (m) => nf(m.train.mae, 3), 3],
    ["MAPE (обучение), %", (m) => nf(m.train.mape, 2), 2],
    ["AIC", (m) => nf(m.train.aic, 1), 1],
    ["BIC", (m) => nf(m.train.bic, 1), 1],
    ["RMSE (тест 2025), ТВт·ч", (m) => nf(m.test.rmse, 3), 3],
    ["MAE (тест 2025), ТВт·ч", (m) => nf(m.test.mae, 3), 3],
    ["MAPE (тест 2025), %", (m) => nf(m.test.mape, 2), 2],
  ];
  document.getElementById("comparisonTable").innerHTML = `
    <thead><tr><th>Показатель</th>${modelIds.map((id) => `<th class="${id === D.best_id ? "best" : ""}">${id}${id === D.best_id ? " — лучшая" : ""}</th>`).join("")}</tr></thead>
    <tbody>${comparisonRows
      .map(
        ([label, fn]) =>
          `<tr><td>${escapeHtml(label)}</td>${modelIds
            .map((id) => `<td class="num ${id === D.best_id ? "best" : ""}">${fn(D.models[id])}</td>`)
            .join("")}</tr>`
      )
      .join("")}</tbody>`;

  // ---------- График сравнения моделей ----------
  const metricDefs = {
    rmse_test: { label: "RMSE на тесте 2025, ТВт·ч", get: (m) => m.test.rmse, digits: 3 },
    mape_test: { label: "MAPE на тесте 2025, %", get: (m) => m.test.mape, digits: 2 },
    aic: { label: "AIC (обучение)", get: (m) => m.train.aic, digits: 1 },
    r2: { label: "R² (обучение)", get: (m) => m.train.r2, digits: 4 },
  };
  let chartComparison = null;
  function renderComparisonChart(metricKey) {
    const def = metricDefs[metricKey];
    const values = modelIds.map((id) => def.get(D.models[id]));
    const bg = modelIds.map((id) => (id === D.best_id ? COLORS.orange : COLORS.blue3));
    if (chartComparison) chartComparison.destroy();
    const chart = new Chart(document.getElementById("chartComparison"), {
      type: "bar",
      data: {
        labels: modelIds,
        datasets: [{ label: def.label, data: values, backgroundColor: bg, borderRadius: 6, maxBarThickness: 54 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (item) => `${def.label}: ${nf(item.parsed.y, def.digits)}` } },
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid, beginAtZero: metricKey !== "r2", title: { display: true, text: def.label } },
        },
      },
      plugins: [valueLabelsPlugin],
    });
    chart.$labelDigits = def.digits;
    chartComparison = chart;
  }
  renderComparisonChart("rmse_test");
  document.getElementById("metricToggle").addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-metric]");
    if (!btn) return;
    document.querySelectorAll("#metricToggle button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderComparisonChart(btn.dataset.metric);
  });

  // ---------- Лучшая модель: коэффициенты и диагностика ----------
  const coefLabels = {
    const: "Свободный член β₀",
    HDD: "HDD (отопление) β₁",
    CDD: "CDD (охлаждение) β₂",
    t: "Тренд t β₃",
    Days: "Длина месяца D β₄",
  };
  document.getElementById("coefTable").innerHTML = `
    <thead><tr><th>Параметр</th><th>Оценка</th><th>Ст. ошибка</th><th>t</th><th>p</th><th>VIF</th></tr></thead>
    <tbody>${D.best_full.coefs
      .map(
        (c) => `<tr>
          <td>${escapeHtml(coefLabels[c.key] || c.key)}</td>
          <td class="num"><strong>${nf(c.estimate, 6)}</strong></td>
          <td class="num">${nf(c.se, 6)}</td>
          <td class="num">${nf(c.t, 2)}</td>
          <td class="num">${pValue(c.p)}</td>
          <td class="num">${c.vif === null || c.vif === undefined || isNaN(c.vif) ? "—" : nf(c.vif, 2)}</td>
        </tr>`
      )
      .join("")}</tbody>`;

  const diagItems = [
    [nf(D.best_full.r2, 4), "R²", ""],
    [nf(D.best_full.adj_r2, 4), "скорр. R²", ""],
    [nf(D.best_full.s, 3), "s, ТВт·ч", ""],
    [nf(D.best_full.rmse, 3), "RMSE, ТВт·ч", ""],
    [pct(D.best_full.mape, 2), "MAPE", ""],
    [nf(D.best_full.f, 1), "F-критерий", ""],
    [nf(D.best_full.dw, 3), "DW", "warn"],
    [nf(D.best_full.rho1, 3), "ρ₁ остатков", "warn"],
    [pValue(D.best_full.jb_p), "p (Жарк–Бера)", "warn"],
    [pValue(D.best_full.bp_p), "p (Брейш–Пэган)", ""],
    [nf(D.best_full.aic, 1), "AIC", ""],
    [nf(D.best_full.bic, 1), "BIC", ""],
  ];
  document.getElementById("diagGrid").innerHTML = diagItems
    .map(([val, label, cls]) => `<div class="diag-item ${cls}"><strong>${escapeHtml(val)}</strong><span>${escapeHtml(label)}</span></div>`)
    .join("");

  // ---------- Графики лучшей модели: факт/расчёт и остатки ----------
  const fitLabels = D.rows.map((r) => dateLabel(r.date));
  new Chart(document.getElementById("chartFit"), {
    type: "line",
    data: {
      labels: fitLabels,
      datasets: [
        { label: "Факт", data: D.rows.map((r) => r.E), borderColor: COLORS.blue, borderWidth: 2, pointRadius: 0, tension: 0.25 },
        { label: "Расчёт M5", data: D.rows.map((r) => r.fitted), borderColor: COLORS.orange, borderWidth: 1.8, borderDash: [6, 4], pointRadius: 0, tension: 0.25 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "top", align: "end" },
        tooltip: { callbacks: { title: (items) => (items.length ? fitLabels[items[0].dataIndex] : ""), label: (item) => `${item.dataset.label}: ${nf(item.parsed.y, 2)} ТВт·ч` } },
      },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0 } }, y: { grid, title: { display: true, text: "ТВт·ч" } } },
    },
  });
  new Chart(document.getElementById("chartResiduals"), {
    type: "bar",
    data: {
      labels: fitLabels,
      datasets: [
        {
          label: "Остаток, ТВт·ч",
          data: D.rows.map((r) => r.resid),
          backgroundColor: D.rows.map((r) => (r.resid >= 0 ? "rgba(31, 78, 121, 0.72)" : "rgba(197, 90, 17, 0.72)")),
          borderRadius: 2,
          barPercentage: 0.9,
          categoryPercentage: 0.95,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (items) => (items.length ? fitLabels[items[0].dataIndex] : ""), label: (item) => `Остаток: ${signed(item.parsed.y, 2)} ТВт·ч` } },
      },
      scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0 } }, y: { grid, title: { display: true, text: "ТВт·ч" } } },
    },
    plugins: [zeroLinePlugin],
  });

  // ---------- Имитационная модель: таблица и гистограмма ----------
  const sim = D.simulation.summary;
  const simRows = [
    ["Среднее", "mean", 2],
    ["Медиана", "median", 2],
    ["Стандартное отклонение", "std", 2],
    ["Минимум", "min", 2],
    ["Максимум", "max", 2],
    ["5%-й перцентиль (P05)", "p05", 2],
    ["95%-й перцентиль (P95)", "p95", 2],
    ["2,5%-й перцентиль", "p025", 2],
    ["97,5%-й перцентиль", "p975", 2],
  ];
  document.getElementById("simTable").innerHTML = `
    <thead><tr><th>Показатель</th><th>2028</th><th>2029</th><th>2030</th><th>За 3 года</th></tr></thead>
    <tbody>${simRows
      .map(
        ([label, key, d]) =>
          `<tr><td>${escapeHtml(label)}</td>${["2028", "2029", "2030", "total"]
            .map((y) => `<td class="num">${nf(sim[y][key], d)}</td>`)
            .join("")}</tr>`
      )
      .join("")}
      <tr><td>Доля сценариев выше уровня 2025 г.</td><td class="num">100 %</td><td class="num">100 %</td><td class="num">100 %</td><td class="num">—</td></tr>
      <tr><td>Доля сценариев выше точечного прогноза</td>${["2028", "2029", "2030"]
        .map((y) => `<td class="num">${nf(sim.prob_above_base[y] * 100, 1)} %</td>`)
        .join("")}<td class="num">—</td></tr>
    </tbody>`;

  const hist = D.simulation.hist2030;
  const histCenters = [];
  for (let i = 0; i < hist.counts.length; i++) histCenters.push((hist.edges[i] + hist.edges[i + 1]) / 2);
  const histPlugin = {
    id: "histMarkers",
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      const x = scales.x;
      const markers = [
        { value: D.simulation.summary["2030"].mean, color: COLORS.blue, label: "среднее" },
        { value: D.simulation.summary["2030"].p05, color: COLORS.orange, label: "P05" },
        { value: D.simulation.summary["2030"].p95, color: COLORS.orange, label: "P95" },
      ];
      ctx.save();
      ctx.font = "600 10px " + getComputedStyle(document.body).fontFamily;
      const binW = hist.edges[1] - hist.edges[0];
      const stepPx = (chartArea.right - chartArea.left) / hist.counts.length;
      markers.forEach((m) => {
        const px = chartArea.left + ((m.value - hist.edges[0]) / binW) * stepPx;
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash(m.label === "среднее" ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(px, chartArea.top + 14);
        ctx.lineTo(px, chartArea.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = m.color;
        ctx.textAlign = "center";
        ctx.fillText(m.label, px, chartArea.top + 10);
      });
      ctx.restore();
    },
  };
  new Chart(document.getElementById("chartHist"), {
    type: "bar",
    data: {
      labels: histCenters.map((v) => nf(v, 0)),
      datasets: [
        {
          label: "Число сценариев",
          data: hist.counts,
          backgroundColor: "rgba(127, 168, 201, 0.78)",
          borderColor: COLORS.blue2,
          borderWidth: 0.8,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => {
              const i = items[0].dataIndex;
              return `${nf(hist.edges[i], 0)}–${nf(hist.edges[i + 1], 0)} ТВт·ч`;
            },
            label: (item) => `Сценариев: ${item.parsed.y}`,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, title: { display: true, text: "Годовой расход в 2030 г., ТВт·ч" }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { grid, beginAtZero: true, title: { display: true, text: "Число сценариев" } },
      },
    },
    plugins: [histPlugin],
  });

  // ---------- Сценарии и месячная таблица (базовые) ----------
  const sc = D.forecast.scenarios;
  document.getElementById("scenarioTable").innerHTML = `
    <thead><tr><th>Сценарий</th><th>2028</th><th>2029</th><th>2030</th></tr></thead>
    <tbody>
      <tr><td>Холодный (−1 °C)</td>${sc.cold.map((v) => `<td class="num">${nf(v, 2)}</td>`).join("")}</tr>
      <tr><td><strong>Базовый (климатическая норма)</strong></td>${sc.base.map((v) => `<td class="num"><strong>${nf(v, 2)}</strong></td>`).join("")}</tr>
      <tr><td>Тёплый (+1 °C)</td>${sc.warm.map((v) => `<td class="num">${nf(v, 2)}</td>`).join("")}</tr>
    </tbody>`;

  const monthlyTable = document.getElementById("monthlyForecastTable");
  function renderMonthlyTable(monthly) {
    monthlyTable.innerHTML = `
      <thead><tr><th>Месяц</th><th>T_norm, °C</th><th>HDD</th><th>CDD</th><th>Прогноз E, ТВт·ч</th><th>P05</th><th>P95</th></tr></thead>
      <tbody>${monthly
        .map(
          (m) => `<tr>
            <td>${escapeHtml(monthLabel(m.year, m.month, true))}</td>
            <td class="num">${nf(m.T_norm, 2)}</td>
            <td class="num">${nf(m.HDD, 1)}</td>
            <td class="num">${nf(m.CDD, 1)}</td>
            <td class="num"><strong>${nf(m.E, 2)}</strong></td>
            <td class="num">${nf(m.sim_p05, 2)}</td>
            <td class="num">${nf(m.sim_p95, 2)}</td>
          </tr>`
        )
        .join("")}</tbody>`;
  }
  const baselineMonthly = D.forecast.monthly.map((m) => ({ ...m }));
  renderMonthlyTable(baselineMonthly);
  const toggleMonthly = document.getElementById("toggleMonthly");
  const monthlyWrap = document.getElementById("monthlyTableWrap");
  toggleMonthly.addEventListener("click", () => {
    const hidden = monthlyWrap.hasAttribute("hidden");
    if (hidden) {
      monthlyWrap.removeAttribute("hidden");
      toggleMonthly.textContent = "Скрыть таблицу";
    } else {
      monthlyWrap.setAttribute("hidden", "");
      toggleMonthly.textContent = "Показать таблицу";
    }
  });

  // ---------- Интерактивный прогноз ----------
  const BASE = {
    b0: D.best_full.coefs[0].estimate,
    b1: D.best_full.coefs[1].estimate,
    b2: D.best_full.coefs[2].estimate,
    b3: D.best_full.coefs[3].estimate,
    b4: D.best_full.coefs[4].estimate,
    sigma: D.best_full.s,
    rho: D.best_full.rho1,
    dT: 0,
  };
  const state = { ...BASE };
  const N_SIM = 300;

  // Шаблон месяцев 2028–2030
  const template = [];
  for (let year = 2028; year <= 2030; year++) {
    for (let month = 1; month <= 12; month++) {
      const clim = D.climate[month - 1];
      template.push({
        year,
        month,
        t: (year - 2019) * 12 + month,
        days: new Date(year, month, 0).getDate(),
        Tnorm: clim.T_norm,
        sigmaT: clim.sigma_T,
      });
    }
  }

  // Обратная функция стандартного нормального распределения (алгоритм Acklam)
  function normInv(p) {
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r, x;
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    } else if (p <= 1 - pl) {
      q = p - 0.5;
      r = q * q;
      x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    return x;
  }

  function percentileSorted(sorted, p) {
    const idx = (sorted.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }
  function stats(arr) {
    const s = Array.from(arr).sort((a, b) => a - b);
    const n = s.length;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += s[i];
    const mean = sum / n;
    let ss = 0;
    for (let i = 0; i < n; i++) ss += (s[i] - mean) ** 2;
    return {
      mean,
      median: percentileSorted(s, 0.5),
      std: Math.sqrt(ss / (n - 1)),
      min: s[0],
      max: s[n - 1],
      p05: percentileSorted(s, 0.05),
      p95: percentileSorted(s, 0.95),
    };
  }

  function computeForecast(params) {
    const { b0, b1, b2, b3, b4, sigma, rho, dT } = params;
    const sigmaU = sigma * Math.sqrt(1 - rho * rho);
    const det = new Array(36);
    for (let j = 0; j < 36; j++) {
      const m = template[j];
      const T = m.Tnorm + dT;
      const hdd = Math.max(0, 18 - T) * m.days;
      const cdd = Math.max(0, T - 20) * m.days;
      det[j] = b0 + b1 * hdd + b2 * cdd + b3 * m.t + b4 * m.days;
    }
    const simMonthly = Array.from({ length: 36 }, () => new Float64Array(N_SIM));
    const annualSim = [new Float64Array(N_SIM), new Float64Array(N_SIM), new Float64Array(N_SIM)];
    for (let i = 1; i <= N_SIM; i++) {
      let prevEps = 0;
      let y0 = 0, y1 = 0, y2 = 0;
      for (let j = 1; j <= 36; j++) {
        const m = template[j - 1];
        const uT = ((i * 37 + j * 101 + 13) % 997 + 0.5) / 997;
        const uE = ((i * 53 + j * 71 + 29) % 991 + 0.5) / 991;
        const T = m.Tnorm + dT + m.sigmaT * normInv(uT);
        const hdd = Math.max(0, 18 - T) * m.days;
        const cdd = Math.max(0, T - 20) * m.days;
        const detE = b0 + b1 * hdd + b2 * cdd + b3 * m.t + b4 * m.days;
        const zE = normInv(uE);
        const eps = j === 1 ? sigma * zE : rho * prevEps + sigmaU * zE;
        prevEps = eps;
        const e = detE + eps;
        simMonthly[j - 1][i - 1] = e;
        if (j <= 12) y0 += e;
        else if (j <= 24) y1 += e;
        else y2 += e;
      }
      annualSim[0][i - 1] = y0;
      annualSim[1][i - 1] = y1;
      annualSim[2][i - 1] = y2;
    }
    const monthly = [];
    const p05m = new Array(36), p95m = new Array(36), meanm = new Array(36);
    for (let j = 0; j < 36; j++) {
      const arr = simMonthly[j];
      const s = Array.from(arr).sort((a, b) => a - b);
      let sum = 0;
      for (let k = 0; k < s.length; k++) sum += s[k];
      p05m[j] = percentileSorted(s, 0.05);
      p95m[j] = percentileSorted(s, 0.95);
      meanm[j] = sum / s.length;
      monthly.push({
        year: template[j].year,
        month: template[j].month,
        T_norm: template[j].Tnorm,
        HDD: Math.max(0, 18 - (template[j].Tnorm + dT)) * template[j].days,
        CDD: Math.max(0, (template[j].Tnorm + dT) - 20) * template[j].days,
        E: det[j],
        sim_p05: p05m[j],
        sim_p95: p95m[j],
      });
    }
    const annual = [];
    let prev = D.forecast.E_2025;
    let point = 0;
    for (let yi = 0; yi < 3; yi++) {
      const st = stats(annualSim[yi]);
      const tot = det.slice(yi * 12, (yi + 1) * 12).reduce((a, b) => a + b, 0);
      point += tot;
      annual.push({
        year: 2028 + yi,
        total: tot,
        sim_p05: st.p05,
        sim_p95: st.p95,
        sim_mean: st.mean,
        sim_std: st.std,
        growth_2025_pct: (tot / D.forecast.E_2025 - 1) * 100,
        growth_prev_pct: (tot / prev - 1) * 100,
      });
      prev = tot;
    }
    return { det, annual, monthly, p05m, p95m, meanm };
  }

  // ---------- График интерактивного прогноза ----------
  const forecastLabels = [];
  const histData = [];
  for (let year = 2022; year <= 2030; year++) {
    for (let month = 1; month <= 12; month++) {
      forecastLabels.push(monthLabel(year, month, true));
      const existing = D.rows.find((r) => r.year === year && r.month === month);
      histData.push(existing ? existing.E : null);
    }
  }
  const FC_OFFSET = 72; // 2028-01 в массиве с 2022-01
  const chartForecastCanvas = document.getElementById("chartForecast");
  const chartForecast = new Chart(chartForecastCanvas, {
    type: "line",
    data: {
      labels: forecastLabels,
      datasets: [
        {
          label: "Факт 2022–2025",
          data: histData,
          borderColor: COLORS.blue,
          backgroundColor: "transparent",
          borderWidth: 2.2,
          pointRadius: 0,
          tension: 0.25,
          spanGaps: false,
          order: 1,
        },
        {
          label: "P05 имитации",
          data: new Array(108).fill(null),
          borderColor: "rgba(197, 90, 17, 0)",
          backgroundColor: "rgba(197, 90, 17, 0)",
          borderWidth: 0,
          pointRadius: 0,
          fill: false,
          spanGaps: false,
          order: 3,
        },
        {
          label: "90%-й интервал (P05–P95)",
          data: new Array(108).fill(null),
          borderColor: "rgba(197, 90, 17, 0)",
          backgroundColor: COLORS.orangeLight,
          borderWidth: 0,
          pointRadius: 0,
          fill: "-1",
          spanGaps: false,
          order: 3,
        },
        {
          label: "Прогноз M5",
          data: new Array(108).fill(null),
          borderColor: COLORS.orange,
          backgroundColor: "transparent",
          borderWidth: 2.6,
          pointRadius: 0,
          tension: 0.25,
          spanGaps: false,
          order: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          filter: (item) => item.datasetIndex === 0 || item.datasetIndex === 3,
          callbacks: {
            title: (items) => (items.length ? forecastLabels[items[0].dataIndex] : ""),
            label: (item) => `${item.dataset.label}: ${nf(item.parsed.y, 2)} ТВт·ч`,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0, autoSkip: true } },
        y: { grid, title: { display: true, text: "Расход, ТВт·ч" } },
      },
    },
  });

  function updateForecastChart(monthly) {
    const p05 = new Array(108).fill(null);
    const p95 = new Array(108).fill(null);
    const pt = new Array(108).fill(null);
    for (let j = 0; j < 36; j++) {
      const m = monthly[j];
      p05[FC_OFFSET + j] = m.sim_p05;
      p95[FC_OFFSET + j] = m.sim_p95;
      pt[FC_OFFSET + j] = m.E;
    }
    chartForecast.data.datasets[1].data = p05;
    chartForecast.data.datasets[2].data = p95;
    chartForecast.data.datasets[3].data = pt;
    chartForecast.update("none");
  }

  // ---------- Отрисовка годового прогноза ----------
  const forecastTable = document.getElementById("forecastTable");
  function renderForecast(annual, isBaseline) {
    if (!annual) {
      // берём базовые значения из results.json
      annual = D.forecast.annual.map((a) => ({
        year: a.year,
        total: a.total,
        sim_p05: a.sim_p05,
        sim_p95: a.sim_p95,
        growth_2025_pct: a.growth_2025_pct,
        growth_prev_pct: a.growth_prev_pct,
      }));
    }
    const total = annual.reduce((s, a) => s + a.total, 0);
    const p05 = annual.reduce((s, a) => s + a.sim_p05, 0);
    const p95 = annual.reduce((s, a) => s + a.sim_p95, 0);
    forecastTable.innerHTML = `
      <thead><tr><th>Год</th><th>Прогноз, ТВт·ч</th><th>90%-й интервал (P05–P95), ТВт·ч</th><th>К 2025 г., %</th><th>К пред. году, %</th></tr></thead>
      <tbody>
        ${annual
          .map(
            (a) => `<tr>
              <td><strong>${a.year}</strong></td>
              <td class="num"><strong>${nf(a.total, 2)}</strong></td>
              <td class="num">${nf(a.sim_p05, 1)} – ${nf(a.sim_p95, 1)}</td>
              <td class="num pos">${signed(a.growth_2025_pct, 2)}</td>
              <td class="num ${a.growth_prev_pct >= 0 ? "pos" : "neg"}">${signed(a.growth_prev_pct, 2)}</td>
            </tr>`
          )
          .join("")}
        <tr class="total-row">
          <td>2028–2030</td>
          <td class="num">${nf(total, 1)}</td>
          <td class="num">${nf(p05, 1)} – ${nf(p95, 1)}</td>
          <td class="num">—</td>
          <td class="num">—</td>
        </tr>
      </tbody>`;
  }

  // ---------- Контролы параметров ----------
  const PARAMS = [
    { key: "b0", label: "β₀ — свободный член", hint: "ТВт·ч", min: -15, max: 15, step: 0.0001, digits: 4 },
    { key: "b1", label: "β₁ — HDD", hint: "ТВт·ч на 1 °C·сут.", min: 0, max: 0.07, step: 0.000001, digits: 6 },
    { key: "b2", label: "β₂ — CDD", hint: "ТВт·ч на 1 °C·сут.", min: 0, max: 0.09, step: 0.000001, digits: 6 },
    { key: "b3", label: "β₃ — тренд t", hint: "ТВт·ч в месяц", min: 0, max: 0.3, step: 0.0001, digits: 6 },
    { key: "b4", label: "β₄ — длина месяца D", hint: "ТВт·ч на 1 день", min: 0, max: 5, step: 0.001, digits: 4 },
    { key: "sigma", label: "σ — стандартная ошибка регрессии", hint: "ТВт·ч", min: 0.5, max: 4, step: 0.001, digits: 3 },
    { key: "rho", label: "ρ — автокорреляция ошибок AR(1)", hint: "безразмерный", min: -0.9, max: 0.9, step: 0.001, digits: 3 },
    { key: "dT", label: "ΔT — сдвиг температуры", hint: "°C к климатической норме", min: -3, max: 3, step: 0.1, digits: 1 },
  ];
  const paramControls = document.getElementById("paramControls");
  paramControls.innerHTML = PARAMS.map(
    (p) => `<div class="param-row">
      <div class="param-top"><label for="param_${p.key}">${escapeHtml(p.label)}</label><output id="out_${p.key}"></output></div>
      <input type="range" id="param_${p.key}" data-key="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}">
      <div class="param-hint">${escapeHtml(p.hint)}</div>
    </div>`
  ).join("");

  function syncControls() {
    PARAMS.forEach((p) => {
      const input = document.getElementById(`param_${p.key}`);
      const out = document.getElementById(`out_${p.key}`);
      input.value = String(state[p.key]);
      out.textContent = nf(state[p.key], p.digits);
    });
  }

  let rafId = null;
  function scheduleRecompute() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      recompute();
    });
  }

  function isChanged() {
    return PARAMS.some((p) => Math.abs(state[p.key] - BASE[p.key]) > 1e-9);
  }

  function recompute() {
    const changed = isChanged();
    const badge = document.getElementById("changedBadge");
    const deltaBadge = document.getElementById("deltaBadge");
    const scenarioLabel = document.getElementById("scenarioLabel");
    badge.hidden = !changed;
    if (!changed) {
      deltaBadge.textContent = "как в отчёте";
      deltaBadge.className = "pill muted";
      scenarioLabel.textContent = "Базовый сценарий";
      renderForecast(null, true);
      renderMonthlyTable(baselineMonthly);
      updateForecastChart(baselineMonthly);
      return;
    }
    const res = computeForecast(state);
    renderForecast(res.annual, false);
    renderMonthlyTable(res.monthly);
    updateForecastChart(res.monthly);
    const base2030 = D.forecast.annual[2].total;
    const diff = res.annual[2].total - base2030;
    deltaBadge.textContent = `2030: ${signed(diff, 1)} ТВт·ч к базовому`;
    deltaBadge.className = "pill";
    if (Math.abs(state.dT) < 1e-9) scenarioLabel.textContent = "Пользовательский сценарий";
    else scenarioLabel.textContent = `ΔT = ${signed(state.dT, 1)} °C`;
    // активная кнопка-пресет
    document.querySelectorAll(".scenario-presets .chip").forEach((chip) => {
      chip.classList.toggle("active", Math.abs(Number(chip.dataset.dt) - state.dT) < 1e-9);
    });
  }

  paramControls.addEventListener("input", (ev) => {
    const input = ev.target.closest("input[type=range][data-key]");
    if (!input) return;
    const key = input.dataset.key;
    state[key] = parseFloat(input.value);
    const def = PARAMS.find((p) => p.key === key);
    document.getElementById(`out_${key}`).textContent = nf(state[key], def.digits);
    scheduleRecompute();
  });

  document.getElementById("resetParams").addEventListener("click", () => {
    Object.assign(state, BASE);
    syncControls();
    document.querySelectorAll(".scenario-presets .chip").forEach((chip) => chip.classList.remove("active"));
    document.querySelector('.scenario-presets .chip[data-dt="0"]').classList.add("active");
    recompute();
  });

  document.querySelectorAll(".scenario-presets .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const dt = Number(chip.dataset.dt);
      state.dT = dt;
      document.getElementById("param_dT").value = String(dt);
      document.getElementById("out_dT").textContent = nf(dt, 1);
      scheduleRecompute();
    });
  });

  // ---------- Источники ----------
  document.getElementById("litList").innerHTML = D.literature.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  document.getElementById("sourceList").innerHTML = D.sources
    .map(
      (s) =>
        `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.id)}. ${escapeHtml(s.title)}</a><small>${escapeHtml(s.note)}</small></li>`
    )
    .join("");

  // ---------- Инициализация ----------
  syncControls();
  document.querySelector('.scenario-presets .chip[data-dt="0"]').classList.add("active");
  updateForecastChart(baselineMonthly);
  renderForecast(null, true);
  recompute();

  // Проверка совпадения JS-имитации с результатами Python/Excel (для отладки: ?test=1)
  if (new URLSearchParams(location.search).get("test") === "1") {
    const res = computeForecast(BASE);
    const diff = {
      det2028: res.annual[0].total - D.forecast.annual[0].total,
      det2030: res.annual[2].total - D.forecast.annual[2].total,
      p05_2030: res.annual[2].sim_p05 - D.forecast.annual[2].sim_p05,
      p95_2030: res.annual[2].sim_p95 - D.forecast.annual[2].sim_p95,
      sim_mean_2028: res.annual[0].sim_mean - D.simulation.summary["2028"].mean,
      p05_month0: res.monthly[0].sim_p05 - D.forecast.monthly[0].sim_p05,
    };
    const pre = document.createElement("pre");
    pre.id = "testOutput";
    pre.textContent = JSON.stringify(diff);
    document.body.appendChild(pre);
  }
})();
