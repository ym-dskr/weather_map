const MAP_CENTER = [36.0, 138.0];
const MAP_ZOOM = 5.5;
const AUTO_REFRESH_MS = 5 * 60 * 1000;

const formatDateTime = (value) => {
  if (!value) {
    return "--";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) {
    return value;
  }
  return parsed.toLocaleString("ja-JP", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatHourLabel = (value) => {
  if (!value) {
    return "--";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) {
    return value;
  }
  return parsed.toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateLabel = (value) => {
  if (!value) {
    return "--";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) {
    return value;
  }
  return parsed.toLocaleDateString("ja-JP", {
    month: "numeric",
    day: "numeric",
  });
};

const weatherIconMap = [
  { pattern: /晴/, icon: "☀️" },
  { pattern: /曇/, icon: "⛅️" },
  { pattern: /雨/, icon: "🌧️" },
  { pattern: /雷/, icon: "⛈️" },
  { pattern: /雪/, icon: "❄️" },
  { pattern: /霧/, icon: "🌫️" },
];

const renderWeatherIcon = (text) => {
  if (!text) {
    return "🌥️";
  }
  const entry = weatherIconMap.find(({ pattern }) => pattern.test(text));
  return entry ? entry.icon : "🌥️";
};

const weatherCodeDescriptions = {
  0: "快晴",
  1: "晴れ",
  2: "晴れ時々曇り",
  3: "曇り",
  45: "霧",
  48: "霧雨",
  51: "弱い雨",
  53: "中雨",
  55: "強い雨",
  56: "凍雨",
  57: "強い凍雨",
  61: "小雨",
  63: "雨",
  65: "強い雨",
  66: "凍雨",
  67: "強い凍雨",
  71: "みぞれ",
  73: "雪",
  75: "強い雪",
  77: "吹雪",
  80: "弱い通り雨",
  81: "雨",
  82: "激しい雨",
  85: "弱い雪",
  86: "強い雪",
  95: "雷雨",
  96: "雷雨（雹）",
  99: "雷雨（激）",
};

const weatherCodeIconMap = {
  0: "☀️",
  1: "🌤️",
  2: "⛅️",
  3: "☁️",
  45: "🌫️",
  48: "🌫️",
  51: "🌧️",
  53: "🌧️",
  55: "🌧️",
  56: "❄️",
  57: "❄️",
  61: "🌦️",
  63: "🌧️",
  65: "🌧️",
  66: "🌧️",
  67: "🌧️",
  71: "🌨️",
  73: "🌨️",
  75: "🌨️",
  77: "🌨️",
  80: "🌧️",
  81: "🌧️",
  82: "🌧️",
  85: "❄️",
  86: "❄️",
  95: "⛈️",
  96: "⛈️",
  99: "⛈️",
};

const renderWeatherIconFromCode = (code) => weatherCodeIconMap[code] ?? "🌥️";
const getWeatherDescriptionFromCode = (code) => weatherCodeDescriptions[code] ?? "不明";

const parseNumeric = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getAreaTemps = (series) => {
  const area = series?.areas?.[0];
  if (!area) {
    return [];
  }

  if (Array.isArray(area.temps) && area.temps.length) {
    return area.temps.map(parseNumeric).filter((value) => value !== null);
  }

  if (
    Array.isArray(area.tempsMin) &&
    Array.isArray(area.tempsMax) &&
    area.tempsMax.length === area.tempsMin.length
  ) {
    return area.tempsMax
      .map((maxValue, index) => {
        const minValue = parseNumeric(area.tempsMin[index]);
        const maxNum = parseNumeric(maxValue);
        if (minValue === null || maxNum === null) {
          return null;
        }
        return (minValue + maxNum) / 2;
      })
      .filter((value) => value !== null);
  }

  return [];
};

const extractTempSeries = (forecastPayload) => {
  if (!Array.isArray(forecastPayload)) {
    return null;
  }

  for (const entry of forecastPayload) {
    const series = entry.timeSeries?.[0];
    if (getAreaTemps(series).length) {
      return series;
    }
  }

  return null;
};

const average = (numbers) => {
  if (!numbers.length) {
    return null;
  }
  const parsed = numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
  return Math.round(parsed);
};

const renderSparkline = (values, { width = 220, height = 60, color = "#38bdf8" } = {}) => {
  if (!values.length) {
    return "<p class='muted'>グラフデータなし</p>";
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(max - min, 1);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return `
    <svg viewBox="0 0 ${width} ${height}" class="sparkline" role="img" aria-label="グラフ">
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" />
    </svg>
  `;
};

const buildForecastCards = (forecastPayload) => {
  const shortSeries = forecastPayload?.[0]?.timeSeries?.[0];
  const midSeries = forecastPayload?.[1]?.timeSeries?.[0];
  const tempSeries = extractTempSeries(forecastPayload);
  const temps = getAreaTemps(tempSeries);
  const tempRange = temps.length ? `${Math.round(Math.min(...temps))}℃ ～ ${Math.round(Math.max(...temps))}℃` : "情報なし";
  const weather = shortSeries?.areas?.[0]?.weathers?.[0] ?? "情報なし";
  const popValues = midSeries?.areas?.[0]?.pops
    ?.map(parseNumeric)
    .filter((value) => value !== null) ?? [];
  const popLabel = popValues.length ? `${average(popValues)}％` : "──";
  const nextTime = shortSeries?.timeDefines?.[0];

  return [
    `<div class="forecast-card">
      <span class="label">短期の天気</span>
      <span class="value">${weather}</span>
      <span class="meta">${nextTime ? formatDateTime(nextTime) : "時間情報なし"}</span>
    </div>`,
    `<div class="forecast-card secondary">
      <span class="label">降水確率 (短期平均)</span>
      <span class="value">${popLabel}</span>
      <span class="meta">直近 ${popValues.length} 回</span>
    </div>`,
    `<div class="forecast-card">
      <span class="label">気温レンジ (短期)</span>
      <span class="value">${tempRange}</span>
      <span class="meta">平均値で表示</span>
    </div>`,
  ];
};

const buildForecastTable = (forecastPayload) => {
  const shortSeries = forecastPayload?.[0]?.timeSeries?.[0];
  const midSeries = forecastPayload?.[1]?.timeSeries?.[0];
  const tempSeries = extractTempSeries(forecastPayload);
  const temps = getAreaTemps(tempSeries);

  const timeDefines = shortSeries?.timeDefines ?? [];
  if (!timeDefines.length) {
    return "<p class='muted'>テーブルデータがありません。</p>";
  }

  const rows = timeDefines
    .slice(0, 6)
    .map((time, index) => {
      const weather = shortSeries?.areas?.[0]?.weathers?.[index] ?? "--";
      const icon = renderWeatherIcon(weather);
      const pop = midSeries?.areas?.[0]?.pops?.[index];
      const popLabel = pop && pop !== "" ? `${pop}%` : "--";
      const tempValue = temps[index];
      const tempLabel = tempValue !== undefined ? `${Math.round(tempValue)}℃` : "--";

      return `
        <tr>
          <td>${formatDateTime(time)}</td>
          <td class="table-icon">${icon}</td>
          <td>${weather}</td>
          <td>${popLabel}</td>
          <td>${tempLabel}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <table>
      <thead>
        <tr>
          <th>日時</th>
          <th>記号</th>
          <th>天気</th>
          <th>降水確率</th>
          <th>気温</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
};

const extractSeriesByField = (forecastPayload, field) => {
  if (!Array.isArray(forecastPayload)) {
    return null;
  }

  for (const entry of forecastPayload) {
    const series = entry.timeSeries?.[0];
    const area = series?.areas?.[0];
    if (area && Array.isArray(area[field]) && area[field].length) {
      return series;
    }
  }
  return null;
};

const parseWindSpeedText = (value) => {
  if (!value) {
    return null;
  }
  const candidate = value.toString();
  const speedMatch = candidate.match(/(\d+(?:\.\d+)?)\s*m\/s/);
  if (speedMatch) {
    return parseNumeric(speedMatch[1]);
  }

  if (/強/.test(candidate)) {
    return 10;
  }
  if (/やや強/.test(candidate)) {
    return 8;
  }
  if (/弱/.test(candidate)) {
    return 4;
  }
  return 6;
};

const mapWeatherToSolar = (label) => {
  if (!label) {
    return 40;
  }
  if (label.includes("晴")) {
    return 100;
  }
  if (label.includes("曇")) {
    return 60;
  }
  if (label.includes("雨") || label.includes("雷")) {
    return 20;
  }
  if (label.includes("雪")) {
    return 30;
  }
  return 50;
};

const mapWeatherToSnow = (label) => {
  if (!label) {
    return 0;
  }
  if (label.includes("雪") || label.includes("吹雪")) {
    return 5;
  }
  return 0;
};

const buildMetricSeries = (forecastPayload) => {
  const shortSeries = extractSeriesByField(forecastPayload, "weathers");
  const tempSeries = extractSeriesByField(forecastPayload, "temps") ?? extractSeriesByField(forecastPayload, "tempsMax");
  const popSeries = extractSeriesByField(forecastPayload, "pops");
  const windSeries = extractSeriesByField(forecastPayload, "winds");

  const temps = getAreaTemps(tempSeries);
  const pops =
    (popSeries?.areas?.[0]?.pops ?? [])
      .map(parseNumeric)
      .filter((value) => value !== null) ?? [];
  const windValues =
    (windSeries?.areas?.[0]?.winds ?? [])
      .map(parseWindSpeedText)
      .filter((value) => value !== null) ?? [];
  const weatherLabels = shortSeries?.areas?.[0]?.weathers ?? [];
  const solarValues = weatherLabels.map(mapWeatherToSolar);
  const snowValues = weatherLabels.map(mapWeatherToSnow);

  const metrics = [];

  if (temps.length) {
    metrics.push({
      id: "temperature",
      label: "気温",
      values: temps,
      display: `${Math.round(average(temps))}℃`,
      hint: "短期平均",
      color: "#f97316",
      axisY: "℃",
      axisX: "時間",
    });
  }

  if (windValues.length) {
    metrics.push({
      id: "wind",
      label: "風速",
      values: windValues,
      display: `${windValues[windValues.length - 1]} m/s`,
      hint: "短期の体感風速",
      color: "#0ea5e9",
      axisY: "m/s",
      axisX: "時間",
    });
  }

  if (pops.length) {
    metrics.push({
      id: "precipitation",
      label: "降水確率",
      values: pops,
      display: `${Math.round(average(pops))}%`,
      hint: "直近の確率",
      color: "#22c55e",
      axisY: "%",
      axisX: "時間",
    });
  }

  if (solarValues.length) {
    metrics.push({
      id: "solar",
      label: "日射量 (相対)",
      values: solarValues,
      display: `${Math.round(average(solarValues))}%`,
      hint: "晴れを 100% とする相対値",
      color: "#fde047",
      axisY: "%",
      axisX: "時間",
    });
  }

  if (snowValues.length) {
    metrics.push({
      id: "snow",
      label: "積雪 (推定 cm)",
      values: snowValues,
      display: `${Math.round(Math.max(...snowValues))} cm`,
      hint: "雪の日は値を上げます",
      color: "#22d3ee",
      axisY: "cm",
      axisX: "時間",
    });
  }

  return metrics;
};

const buildMetricCards = (forecastPayload) => {
  const metrics = buildMetricSeries(forecastPayload);
  if (!metrics.length) {
    return "<p class='muted'>メトリックデータがありません。</p>";
  }

  return metrics
    .map(
      (metric) => `
      <article class="metric-card">
        <div>
          <div class="metric-label">${metric.label}</div>
          <div class="metric-value">${metric.display}</div>
        </div>
        <div class="metric-graph">
          ${metric.values.length ? renderSparkline(metric.values, { color: metric.color }) : "<p class='muted'>データ不足</p>"}
        </div>
        <div class="axis-labels">
          <span>縦軸: ${metric.axisY ?? "値"}</span>
          <span>横軸: ${metric.axisX ?? "時間"}</span>
        </div>
        <div class="metric-foot">${metric.hint}</div>
      </article>
    `
    )
    .join("");
};

const buildHourlyTable = (openMeteo) => {
  const hourly = openMeteo?.hourly;
  const times = Array.isArray(hourly?.time) ? hourly.time : [];
  if (!times.length) {
    return "<p class='muted'>1時間ごとのデータがありません。</p>";
  }
  const temps = Array.isArray(hourly?.temperature_2m) ? hourly.temperature_2m : [];
  const pops = Array.isArray(hourly?.precipitation) ? hourly.precipitation : [];
  const winds = Array.isArray(hourly?.windspeed_10m) ? hourly.windspeed_10m : [];
  const solar = Array.isArray(hourly?.shortwave_radiation) ? hourly.shortwave_radiation : [];
  const codes = Array.isArray(hourly?.weathercode) ? hourly.weathercode : [];
  const itemCount = Math.min(12, times.length);

  const rows = times
    .slice(0, itemCount)
    .map((time, index) => {
      const code = codes[index];
      const temp = temps[index];
      const pop = pops[index];
      const wind = winds[index];
      const rad = solar[index];

      return `
        <tr>
          <td>${formatHourLabel(time)}</td>
          <td class="table-icon">${renderWeatherIconFromCode(code)}</td>
          <td>${getWeatherDescriptionFromCode(code)}</td>
          <td>${temp !== undefined ? `${temp.toFixed(1)}℃` : "--"}</td>
          <td>${pop !== undefined ? `${pop.toFixed(1)} mm` : "--"}</td>
          <td>${wind !== undefined ? `${wind.toFixed(1)} m/s` : "--"}</td>
          <td>${rad !== undefined ? `${Math.round(rad)} Wh/m²` : "--"}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>時間</th>
            <th>記号</th>
            <th>天気</th>
            <th>気温</th>
            <th>降水量</th>
            <th>風速</th>
            <th>日射量</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
};

let todayChart = null;
let day3Chart = null;
let weekChart = null;

const updateChartInstance = (instance, containerId, config) => {
  if (instance) {
    instance.update(config, true, true);
    return instance;
  }
  return Highcharts.chart(containerId, config);
};

const renderOpenMeteoCharts = (openMeteo) => {
  const containers = [document.getElementById("chart-today"), document.getElementById("chart-3day"), document.getElementById("chart-7day")];

  if (containers.some((node) => !node)) {
    return;
  }

  if (!openMeteo || typeof Highcharts === "undefined") {
    const fallback = "<p class='muted'>Highcharts か Open-Meteo データが利用できません。</p>";
    containers.forEach((node) => (node.innerHTML = fallback));
    return;
  }

  const hourly = openMeteo?.hourly ?? {};
  const timesToday = Array.isArray(hourly.time) ? hourly.time.slice(0, 24) : [];
  const tempSeries = Array.isArray(hourly.temperature_2m) ? hourly.temperature_2m.slice(0, timesToday.length) : [];
  const precipSeries = Array.isArray(hourly.precipitation) ? hourly.precipitation.slice(0, timesToday.length) : [];
  const windSeries = Array.isArray(hourly.windspeed_10m) ? hourly.windspeed_10m.slice(0, timesToday.length) : [];

  const categoriesToday = timesToday.map((value) => formatHourLabel(value));

  const todayConfig = {
    chart: { zoomType: "x" },
    title: { text: "当日（24時間）の温度・降水・風速" },
    xAxis: { categories: categoriesToday, labels: { rotation: -45 } },
    yAxis: [
      { title: { text: "気温 (℃)" }, opposite: false },
      { title: { text: "降水量 (mm)" }, opposite: true },
    ],
    tooltip: { shared: true },
    series: [
      {
        name: "気温",
        type: "line",
        data: tempSeries.map((value) => (value === undefined ? null : Number(value))),
        color: "#f97316",
      },
      {
        name: "降水量",
        type: "column",
        data: precipSeries.map((value) => (value === undefined ? null : Number(value))),
        color: "#22c55e",
        yAxis: 1,
      },
      {
        name: "風速",
        type: "line",
        dashStyle: "ShortDash",
        data: windSeries.map((value) => (value === undefined ? null : Number(value))),
        color: "#0ea5e9",
      },
    ],
    legend: { align: "center" },
    credits: { enabled: false },
  };

  todayChart = updateChartInstance(todayChart, "chart-today", todayConfig);

  const daily = openMeteo?.daily ?? {};
  const dayTimes = Array.isArray(daily.time) ? daily.time : [];
  const tempMax = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max : [];
  const tempMin = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min : [];
  const precipDaily = Array.isArray(daily.precipitation_sum) ? daily.precipitation_sum : [];
  const solarDaily = Array.isArray(daily.shortwave_radiation_sum) ? daily.shortwave_radiation_sum : [];

  const buildDailyConfig = (limit, title) => {
    const sliceTimes = dayTimes.slice(0, limit);
    const categories = sliceTimes.map((value) => formatDateLabel(value));
    const maxSeries = tempMax.slice(0, categories.length).map((value) => (value === undefined ? null : Number(value)));
    const minSeries = tempMin.slice(0, categories.length).map((value) => (value === undefined ? null : Number(value)));
    const precipSeries = precipDaily.slice(0, categories.length).map((value) => (value === undefined ? null : Number(value)));
    const solarSeries = solarDaily.slice(0, categories.length).map((value) => (value === undefined ? null : Number(value)));

    return {
      chart: { zoomType: "x" },
      title: { text: title },
      xAxis: { categories },
      yAxis: [
        { title: { text: "気温 (℃)" } },
        { title: { text: "降水量 / 日射量" }, opposite: true },
      ],
      series: [
        { name: "最高気温", type: "line", data: maxSeries, color: "#facc15" },
        { name: "最低気温", type: "line", data: minSeries, color: "#ef4444" },
        { name: "降水量", type: "column", data: precipSeries, color: "#22c55e", yAxis: 1 },
        {
          name: "日射量",
          type: "column",
          data: solarSeries,
          color: "#fbbf24",
          yAxis: 1,
          pointPadding: 0.2,
          pointPlacement: 0.1,
        },
      ],
      tooltip: { shared: true },
      legend: { align: "center" },
      credits: { enabled: false },
    };
  };

  day3Chart = updateChartInstance(day3Chart, "chart-3day", buildDailyConfig(3, "3日先の予報"));
  weekChart = updateChartInstance(weekChart, "chart-7day", buildDailyConfig(7, "1週間先の予報"));
};

function destroyCharts() {
  [todayChart, day3Chart, weekChart].forEach((chart) => {
    if (chart) {
      chart.destroy();
    }
  });
  todayChart = null;
  day3Chart = null;
  weekChart = null;
}

const buildDailyTable = (openMeteo, limit) => {
  const daily = openMeteo?.daily;
  const times = Array.isArray(daily?.time) ? daily.time : [];
  if (!times.length) {
    return "<p class='muted'>日次データがありません。</p>";
  }
  const codes = Array.isArray(daily?.weathercode) ? daily.weathercode : [];
  const tempsMax = Array.isArray(daily?.temperature_2m_max) ? daily.temperature_2m_max : [];
  const tempsMin = Array.isArray(daily?.temperature_2m_min) ? daily.temperature_2m_min : [];
  const precip = Array.isArray(daily?.precipitation_sum) ? daily.precipitation_sum : [];
  const solar = Array.isArray(daily?.shortwave_radiation_sum) ? daily.shortwave_radiation_sum : [];
  const rowsCount = Math.min(limit, times.length);

  const rows = times
    .slice(0, rowsCount)
    .map((time, index) => {
      const code = codes[index];
      const tempMax = tempsMax[index];
      const tempMin = tempsMin[index];
      const precipVal = precip[index];
      const solarVal = solar[index];

      return `
        <tr>
          <td>${formatDateLabel(time)}</td>
          <td class="table-icon">${renderWeatherIconFromCode(code)}</td>
          <td>${getWeatherDescriptionFromCode(code)}</td>
          <td>${tempMin !== undefined && tempMax !== undefined ? `${Math.round(tempMin)}℃ / ${Math.round(tempMax)}℃` : "--"}</td>
          <td>${precipVal !== undefined ? `${precipVal.toFixed(1)} mm` : "--"}</td>
          <td>${solarVal !== undefined ? `${Math.round(solarVal)} Wh/m²` : "--"}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>日付</th>
            <th>記号</th>
            <th>天気</th>
            <th>最高/最低</th>
            <th>降水合計</th>
            <th>日射量</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
};

const buildOpenMeteoTables = (openMeteo) => {
  if (!openMeteo) {
    return "<p class='muted'>Open-Meteo データがありません。</p>";
  }

  return `
    <section class="open-meteo-section">
      <h3>1時間ごとの予報</h3>
      ${buildHourlyTable(openMeteo)}
    </section>
    <section class="open-meteo-section">
      <h3>3日先（日次）</h3>
      ${buildDailyTable(openMeteo, 3)}
    </section>
    <section class="open-meteo-section">
      <h3>1週間先（日次）</h3>
      ${buildDailyTable(openMeteo, 7)}
    </section>
  `;
};

const createForecastDetail = (forecastPayload, openMeteo, office) => {
  if (!Array.isArray(forecastPayload) || forecastPayload.length === 0) {
    return "<p class='muted'>予報データがありません。</p>";
  }

  const shortEntry = forecastPayload[0];
  const cards = buildForecastCards(forecastPayload);
  const table = buildForecastTable(forecastPayload);

  return `
    <div class="detail-meta">
      <span>${shortEntry?.publishingOffice ?? office.label}</span>
      <span>報告: ${shortEntry?.reportDatetime ? formatDateTime(shortEntry.reportDatetime) : "不明"}</span>
    </div>
    <section class="forecast-cards">
      ${cards.join("")}
    </section>
    <section class="metric-section">
      ${buildMetricCards(forecastPayload)}
    </section>
    <section class="chart-panel">
      <h3>Highcharts グラフ</h3>
      <div class="chart-grid">
        <div class="chart-box">
          <h4>当日 (24時間)</h4>
          <div id="chart-today"></div>
        </div>
        <div class="chart-box">
          <h4>3日先</h4>
          <div id="chart-3day"></div>
        </div>
        <div class="chart-box">
          <h4>1週間先</h4>
          <div id="chart-7day"></div>
        </div>
      </div>
    </section>
    ${buildOpenMeteoTables(openMeteo)}
    <div class="table-wrapper">
      ${table}
    </div>
  `;
};

document.addEventListener("DOMContentLoaded", () => {
  const map = L.map("map", {
    zoomControl: false,
    attributionControl: true,
  }).setView(MAP_CENTER, MAP_ZOOM);

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 12,
    minZoom: 4,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
  }).addTo(map);

  const markerLayer = L.layerGroup().addTo(map);
  const markers = new Map();

  const lastUpdateEl = document.getElementById("last-update");
  const statusEl = document.getElementById("status-text");
  const schedulerHint = document.getElementById("scheduler-hint");
  const detailTitle = document.getElementById("detail-title");
  const detailBody = document.getElementById("detail-body");
  const refreshButton = document.getElementById("refresh");

  let currentSelection = null;
  let cachedForecasts = null;

  const selectOffice = (officeId) => {
    currentSelection = officeId;
    const office = cachedForecasts?.offices?.[officeId];
    const officeForecasts = cachedForecasts?.forecasts?.[officeId];
    const jmaForecast = officeForecasts?.jma;
    const openMeteo = officeForecasts?.open_meteo;

    if (!office || !jmaForecast) {
      detailTitle.textContent = office?.label ?? "データがありません";
      detailBody.innerHTML =
        "<p class='muted'>現在はこの官署のデータがありません。少し時間を空けて再読み込みしてください。</p>";
      return;
    }

    detailTitle.textContent = office.label;
    destroyCharts();
    detailBody.innerHTML = createForecastDetail(jmaForecast, openMeteo, office);
    renderOpenMeteoCharts(openMeteo);
  };

  const buildMarker = (office) => {
    if (markers.has(office.id)) {
      return markers.get(office.id);
    }

    const marker = L.marker([office.lat, office.lon], { title: office.label });
    marker.layerId = office.id;
    marker.on("click", () => {
      selectOffice(office.id);
    });

    marker.addTo(markerLayer);
    markers.set(office.id, marker);
    return marker;
  };

  const refreshData = async () => {
    statusEl.textContent = "更新中…";
    statusEl.classList.remove("status-error");
    try {
      const response = await fetch("/api/forecasts", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`読み込み失敗: ${response.status}`);
      }

      const payload = await response.json();
      cachedForecasts = payload;
      lastUpdateEl.textContent = formatDateTime(payload.last_update);
      schedulerHint.textContent = payload.next_run
        ? `次回更新予定: ${formatDateTime(payload.next_run)}`
        : "";
      statusEl.textContent = "最新情報";

      const offices = Object.values(payload.offices ?? {});
      offices.forEach((office) => {
        const marker = buildMarker(office);
        const officeForecasts = payload.forecasts?.[office.id]?.jma;
        const previewWeather =
          officeForecasts?.[0]?.timeSeries?.[0]?.areas?.[0]?.weathers?.[0] ?? "情報なし";
        marker.bindPopup(`<strong>${office.label}</strong><br /><small>${previewWeather}</small>`);
      });

      if (currentSelection) {
        selectOffice(currentSelection);
      }
    } catch (error) {
      console.error(error);
      statusEl.textContent = "取得エラー";
      statusEl.classList.add("status-error");
    } finally {
      refreshButton.disabled = false;
    }
  };

  refreshButton.addEventListener("click", () => {
    refreshButton.disabled = true;
    refreshData();
  });

  refreshData();
  setInterval(refreshData, AUTO_REFRESH_MS);
});
