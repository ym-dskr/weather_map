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

const parseDateValue = (value) => {
  if (!value) {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? null : parsed;
};

const findStartIndex = (times, fromDate) => {
  if (!Array.isArray(times) || !times.length) {
    return 0;
  }
  const anchor = parseDateValue(fromDate);
  if (!anchor) {
    return 0;
  }
  const index = times.findIndex((time) => {
    const parsed = parseDateValue(time);
    return parsed && parsed >= anchor;
  });
  return index === -1 ? 0 : index;
};

const numbersFrom = (values, startIndex = 0) => {
  if (!Array.isArray(values)) {
    return [];
  }
  return values
    .slice(startIndex)
    .map(parseNumeric)
    .filter((value) => value !== null);
};

const sliceHours = (values, startIndex, hours = 24) => {
  if (!Array.isArray(values)) {
    return [];
  }
  return values.slice(startIndex, startIndex + hours);
};

const sumNumbers = (values) => values.reduce((sum, value) => sum + value, 0);
const convertMjToWh = (value) => {
  const num = parseNumeric(value);
  return num === null ? null : num * MJ_TO_WH;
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

const MJ_TO_WH = 277.778;

const weatherThemes = [
  {
    match: (code) => [0, 1, 2].includes(code),
    primary: "#fff4d5",
    secondary: "#fde68a",
    text: "#1f2937",
  },
  {
    match: (code) => code === 3 || code === 45 || code === 48,
    primary: "#e2e8f0",
    secondary: "#cbd5e1",
    text: "#0f172a",
  },
  {
    match: (code) => [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code),
    primary: "#0b3b74",
    secondary: "#1f2937",
    text: "#f8fafc",
  },
  {
    match: (code) => [71, 73, 75, 77, 85, 86].includes(code),
    primary: "#e0f2fe",
    secondary: "#bfdbfe",
    text: "#0f172a",
  },
];

const applyWeatherTheme = (code) => {
  const theme = weatherThemes.find((entry) => entry.match(code));
  if (!theme) {
    return;
  }
  const root = document.documentElement;
  root.style.setProperty("--card-bg-primary", theme.primary);
  root.style.setProperty("--card-bg-secondary", theme.secondary);
  root.style.setProperty("--card-text", theme.text);
};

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

const buildForecastCards = (openMeteo, updatedAt) => {
  const hourly = openMeteo?.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const startIndex = findStartIndex(times, updatedAt);
  const temps = numbersFrom(hourly.temperature_2m, startIndex);
  const precip = numbersFrom(hourly.precipitation, startIndex);
  const winds = numbersFrom(hourly.windspeed_10m, startIndex);
  const codes = Array.isArray(hourly.weathercode) ? hourly.weathercode.slice(startIndex) : [];

  const currentWeatherCode = openMeteo?.current_weather?.weathercode ?? codes[0];
  const currentTime = openMeteo?.current_weather?.time ?? times[startIndex];

  const avgTemp24 = temps.length ? average(temps.slice(0, 24)) : null;
  const precip24 = precip.length ? sumNumbers(precip.slice(0, 24)) : null;
  const windMax24 = winds.length ? Math.max(...winds.slice(0, 24)) : null;

  return [
    `<div class="forecast-card">
      <span class="label">直近の天気</span>
      <span class="value">${renderWeatherIconFromCode(currentWeatherCode)} ${getWeatherDescriptionFromCode(currentWeatherCode)}</span>
      <span class="meta">${currentTime ? formatDateTime(currentTime) : "時間情報なし"}</span>
    </div>`,
    `<div class="forecast-card secondary">
      <span class="label">平均気温 (24h)</span>
      <span class="value">${avgTemp24 !== null ? `${avgTemp24.toFixed(1)}℃` : "情報なし"}</span>
      <span class="meta">更新以降 24 時間平均</span>
    </div>`,
    `<div class="forecast-card">
      <span class="label">降水合計 / 最大風速 (24h)</span>
      <span class="value">
        ${precip24 !== null ? `${precip24.toFixed(1)} mm` : "--"} /
        ${windMax24 !== null ? `${windMax24.toFixed(1)} m/s` : "--"}
      </span>
      <span class="meta">更新以降 24 時間の推定値</span>
    </div>`,
  ];
};

const buildForecastTable = (openMeteo, updatedAt) => {
  const hourly = openMeteo?.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  if (!times.length) {
    return "<p class='muted'>テーブルデータがありません。</p>";
  }

  const temps = hourly.temperature_2m ?? [];
  const precip = hourly.precipitation ?? [];
  const winds = hourly.windspeed_10m ?? [];
  const radiation = hourly.shortwave_radiation ?? [];
  const codes = hourly.weathercode ?? [];
  const startIndex = findStartIndex(times, updatedAt);

  if (startIndex >= times.length) {
    return "<p class='muted'>更新時刻以降のデータがありません。</p>";
  }

  const rows = times
    .slice(startIndex)
    .map((time, offset) => {
      const index = startIndex + offset;
      const tempValue = parseNumeric(temps[index]);
      const precipValue = parseNumeric(precip[index]);
      const windValue = parseNumeric(winds[index]);
      const radValue = parseNumeric(radiation[index]);
      const code = codes[index];

      return `
        <tr>
          <td>${formatDateTime(time)}</td>
          <td class="table-icon">${renderWeatherIconFromCode(code)}</td>
          <td>${getWeatherDescriptionFromCode(code)}</td>
          <td>${tempValue !== null ? `${tempValue.toFixed(1)}℃` : "--"}</td>
          <td>${precipValue !== null ? `${precipValue.toFixed(1)} mm` : "--"}</td>
          <td>${windValue !== null ? `${windValue.toFixed(1)} m/s` : "--"}</td>
          <td>${radValue !== null ? `${Math.round(radValue)} Wh/m²` : "--"}</td>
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

const buildMetricSeries = (openMeteo, updatedAt) => {
  const hourly = openMeteo?.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const startIndex = findStartIndex(times, updatedAt);

  const temps = sliceHours(hourly.temperature_2m, startIndex, 24).map(parseNumeric).filter((v) => v !== null);
  const precip = sliceHours(hourly.precipitation, startIndex, 24).map(parseNumeric).filter((v) => v !== null);
  const windValues = sliceHours(hourly.windspeed_10m, startIndex, 24).map(parseNumeric).filter((v) => v !== null);
  const solarValuesRaw = sliceHours(hourly.shortwave_radiation, startIndex, 24).map(parseNumeric).filter((v) => v !== null);
  const codes = Array.isArray(hourly.weathercode)
    ? hourly.weathercode.slice(startIndex, startIndex + 24)
    : [];
  const weatherLabels = codes.map(getWeatherDescriptionFromCode);
  const snowValues = weatherLabels.map(mapWeatherToSnow);

  const metrics = [];

  if (temps.length) {
    metrics.push({
      id: "temperature",
      label: "気温",
      values: temps,
      display: `${temps[0].toFixed(1)}℃ → ${temps[Math.min(temps.length - 1, 23)].toFixed(1)}℃`,
      hint: "更新以降24hの推移",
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
      display: `${Math.max(...windValues.slice(0, 24)).toFixed(1)} m/s`,
      hint: "更新以降24hの最大",
      color: "#0ea5e9",
      axisY: "m/s",
      axisX: "時間",
    });
  }

  if (precip.length) {
    metrics.push({
      id: "precipitation",
      label: "降水量",
      values: precip,
      display: `${sumNumbers(precip.slice(0, 24)).toFixed(1)} mm`,
      hint: "更新以降24hの合計",
      color: "#22c55e",
      axisY: "mm",
      axisX: "時間",
    });
  }

  if (solarValuesRaw.length) {
    metrics.push({
      id: "solar",
      label: "日射量",
      values: solarValuesRaw,
      display: `${Math.round(sumNumbers(solarValuesRaw))} Wh/m²`,
      hint: "更新以降24hの合計 (Wh/m²)",
      color: "#fde047",
      axisY: "Wh/m²",
      axisX: "時間",
    });
  } else if (weatherLabels.length) {
    const solarEstimates = weatherLabels.map(mapWeatherToSolar);
    metrics.push({
      id: "solar-estimated",
      label: "日射量 (推定)",
      values: solarEstimates,
      display: `${Math.round(average(solarEstimates))}%`,
      hint: "天気記号からの推定値",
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
      hint: "雪の予報時に増加",
      color: "#22d3ee",
      axisY: "cm",
      axisX: "時間",
    });
  }

  return metrics;
};

const buildMetricCards = (openMeteo, updatedAt) => {
  const metrics = buildMetricSeries(openMeteo, updatedAt);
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

const buildHourlyTable = (openMeteo, updatedAt) => {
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

  const startIndex = findStartIndex(times, updatedAt);
  if (startIndex >= times.length) {
    return "<p class='muted'>更新以降の1時間データがありません。</p>";
  }
  const rows = times
    .slice(startIndex)
    .map((time, index) => {
      const actualIndex = startIndex + index;
      const code = codes[actualIndex];
      const temp = parseNumeric(temps[actualIndex]);
      const pop = parseNumeric(pops[actualIndex]);
      const wind = parseNumeric(winds[actualIndex]);
      const rad = parseNumeric(solar[actualIndex]);

      return `
        <tr>
          <td>${formatDateLabel(time)}</td>
          <td>${formatHourLabel(time)}</td>
          <td class="table-icon">${renderWeatherIconFromCode(code)}</td>
          <td>${getWeatherDescriptionFromCode(code)}</td>
          <td>${temp !== null ? `${temp.toFixed(1)}℃` : "--"}</td>
          <td>${pop !== null ? `${pop.toFixed(1)} mm` : "--"}</td>
          <td>${wind !== null ? `${wind.toFixed(1)} m/s` : "--"}</td>
          <td>${rad !== null ? `${Math.round(rad)} Wh/m²` : "--"}</td>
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

const buildDailyTable = (openMeteo, updatedAt) => {
  const daily = openMeteo?.daily;
  const times = Array.isArray(daily?.time) ? daily.time : [];
  if (!times.length) {
    return "<p class='muted'>日次データがありません。</p>";
  }
  const codes = Array.isArray(daily?.weathercode) ? daily.weathercode : [];
  const tempsMax = Array.isArray(daily?.temperature_2m_max) ? daily.temperature_2m_max : [];
  const tempsMin = Array.isArray(daily?.temperature_2m_min) ? daily.temperature_2m_min : [];
  const precip = Array.isArray(daily?.precipitation_sum) ? daily.precipitation_sum : [];
  const windMean = Array.isArray(daily?.windspeed_10m_mean) ? daily.windspeed_10m_mean : [];
  const solar = Array.isArray(daily?.shortwave_radiation_sum) ? daily.shortwave_radiation_sum : [];
  const startIndex = findStartIndex(times, updatedAt);
  const rowsCount = Math.max(times.length - startIndex, 0);
  if (rowsCount === 0) {
    return "<p class='muted'>更新以降の日次データがありません。</p>";
  }

  const rows = times
    .slice(startIndex, startIndex + rowsCount)
    .map((time, index) => {
      const actualIndex = startIndex + index;
      const code = codes[actualIndex];
      const tempMax = tempsMax[actualIndex];
      const tempMin = tempsMin[actualIndex];
      const precipVal = precip[actualIndex];
      const windVal = windMean[actualIndex];
      const solarVal = convertMjToWh(solar[actualIndex]);

      return `
        <tr>
          <td>${formatDateLabel(time)}</td>
          <td class="table-icon">${renderWeatherIconFromCode(code)}</td>
          <td>${getWeatherDescriptionFromCode(code)}</td>
          <td>${tempMin !== undefined && tempMax !== undefined ? `${Math.round(tempMax)}℃ / ${Math.round(tempMin)}℃` : "--"}</td>
          <td>${precipVal !== undefined ? `${precipVal.toFixed(1)} mm` : "--"}</td>
          <td>${windVal !== undefined ? `${windVal.toFixed(1)} m/s` : "--"}</td>
          <td>${solarVal !== null ? `${solarVal.toFixed(0)} Wh/m²` : "--"}</td>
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
            <th>平均風速</th>
            <th>降水合計</th>
            <th>日射量 (Wh/m²)</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
};

const buildTableSummary = (openMeteo, updatedAt) => {
  const daily = openMeteo?.daily ?? {};
  const dayTimes = Array.isArray(daily.time) ? daily.time : [];
  const dayStartIndex = findStartIndex(dayTimes, updatedAt);
  const maxTemps = Array.isArray(daily.temperature_2m_max)
    ? daily.temperature_2m_max.slice(dayStartIndex).map(parseNumeric).filter((v) => v !== null)
    : [];
  const minTemps = Array.isArray(daily.temperature_2m_min)
    ? daily.temperature_2m_min.slice(dayStartIndex).map(parseNumeric).filter((v) => v !== null)
    : [];
  const precipTotals = Array.isArray(daily.precipitation_sum)
    ? daily.precipitation_sum.slice(dayStartIndex).map(parseNumeric).filter((v) => v !== null)
    : [];

  const hourly = openMeteo?.hourly ?? {};
  const hourTimes = Array.isArray(hourly.time) ? hourly.time : [];
  const hourStartIndex = findStartIndex(hourTimes, updatedAt);
  const windValues = numbersFrom(hourly.windspeed_10m, hourStartIndex);
  const tempHourValues = numbersFrom(hourly.temperature_2m, hourStartIndex);
  const precipHourValues = numbersFrom(hourly.precipitation, hourStartIndex);
  const dayLabelStart = dayTimes[dayStartIndex] ? formatDateLabel(dayTimes[dayStartIndex]) : null;
  const dayLabelEnd = dayTimes[dayTimes.length - 1] ? formatDateLabel(dayTimes[dayTimes.length - 1]) : null;
  const hourLabelStart = hourTimes[hourStartIndex] ? formatDateTime(hourTimes[hourStartIndex]) : null;
  const hourLabelEnd = hourTimes[hourTimes.length - 1] ? formatDateTime(hourTimes[hourTimes.length - 1]) : null;

  if (!maxTemps.length && !minTemps.length && !precipTotals.length && !windValues.length) {
    return "";
  }

  const maxHigh = maxTemps.length ? Math.max(...maxTemps) : null;
  const minLow = minTemps.length ? Math.min(...minTemps) : null;
  const maxPrecip = precipTotals.length ? Math.max(...precipTotals) : null;
  const peakWind = windValues.length ? Math.max(...windValues) : null;
  const avgWindDaily = windValues.length ? (sumNumbers(windValues) / windValues.length) : null;
  const avgTemp = tempHourValues.length ? (sumNumbers(tempHourValues) / tempHourValues.length) : null;
  const totalPrecipHourly = precipHourValues.length ? sumNumbers(precipHourValues) : null;

  return `
    <div class="table-summary">
      ${dayLabelStart && dayLabelEnd ? `<span class="table-chip">日次: ${dayLabelStart} 〜 ${dayLabelEnd}</span>` : ""}
      ${maxHigh !== null ? `<span class="table-chip">日次最高気温ピーク: ${Math.round(maxHigh)}℃</span>` : ""}
      ${minLow !== null ? `<span class="table-chip">日次最低気温ボトム: ${Math.round(minLow)}℃</span>` : ""}
      ${maxPrecip !== null ? `<span class="table-chip">日次最大降水 (mm): ${maxPrecip.toFixed(1)} mm</span>` : ""}
      ${avgWindDaily !== null ? `<span class="table-chip">日次平均風速 (1h換算): ${avgWindDaily.toFixed(1)} m/s</span>` : ""}
    </div>
    <div class="table-summary">
      ${hourLabelStart && hourLabelEnd ? `<span class="table-chip">時間単位: ${hourLabelStart} 〜 ${hourLabelEnd}</span>` : ""}
      ${avgTemp !== null ? `<span class="table-chip">時間平均気温: ${avgTemp.toFixed(1)}℃</span>` : ""}
      ${totalPrecipHourly !== null ? `<span class="table-chip">時間累計降水: ${totalPrecipHourly.toFixed(1)} mm</span>` : ""}
      ${peakWind !== null ? `<span class="table-chip">時間最大風速: ${peakWind.toFixed(1)} m/s</span>` : ""}
    </div>
  `;
};

let dailyChart = null;
let weekChart = null;
let lastUpdateAt = null;

const updateChartInstance = (instance, containerId, config) => {
  if (instance) {
    instance.update(config, true, true);
    return instance;
  }
  return Highcharts.chart(containerId, config);
};

const renderOpenMeteoCharts = (openMeteo) => {
  const dailyContainer = document.getElementById("chart-daily");
  const weekContainer = document.getElementById("chart-week");
  const weekStartSlider = document.querySelector("[data-week-start]");
  const weekEndSlider = document.querySelector("[data-week-end]");
  const weekRangeLabel = document.querySelector("[data-week-range]");

  if (!dailyContainer || !weekContainer) {
    return;
  }

  if (!openMeteo || typeof Highcharts === "undefined") {
    const fallback = "<p class='muted'>Highcharts か Open-Meteo データが利用できません。</p>";
    dailyContainer.innerHTML = fallback;
    weekContainer.innerHTML = fallback;
    return;
  }

  const daily = openMeteo?.daily ?? {};
  const dayTimes = Array.isArray(daily.time) ? daily.time : [];
  const dayStartIndex = findStartIndex(dayTimes, lastUpdateAt);
  const categoriesDaily = dayTimes.slice(dayStartIndex).map((value) => formatDateLabel(value));
  const tempMax = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max.slice(dayStartIndex) : [];
  const tempMin = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min.slice(dayStartIndex) : [];
  const precipDaily = Array.isArray(daily.precipitation_sum) ? daily.precipitation_sum.slice(dayStartIndex) : [];
  const solarDaily = Array.isArray(daily.shortwave_radiation_sum) ? daily.shortwave_radiation_sum.slice(dayStartIndex) : [];
  const windDaily = Array.isArray(daily.windspeed_10m_mean) ? daily.windspeed_10m_mean.slice(dayStartIndex) : [];
  const solarDailyWh = solarDaily.map(convertMjToWh);

  const dailyConfig = {
    chart: { zoomType: "x" },
    title: { text: "1週間先までの日次グラフ" },
    xAxis: { categories: categoriesDaily, labels: { rotation: -20 } },
    yAxis: [
      { title: { text: "気温 (℃)" } },
      { title: { text: "降水量 (mm)" }, opposite: true },
      { title: { text: "日射量 (Wh/m²)" }, opposite: true },
      { title: { text: "平均風速 (m/s)" }, opposite: true },
    ],
    tooltip: { shared: true },
    series: [
      { name: "最高気温 (日最高)", type: "line", data: tempMax.map((v) => (v === undefined ? null : Number(v))), color: "#facc15" },
      { name: "最低気温 (日最低)", type: "line", data: tempMin.map((v) => (v === undefined ? null : Number(v))), color: "#ef4444" },
      { name: "降水量 (日合計, mm)", type: "column", data: precipDaily.map((v) => (v === undefined ? null : Number(v))), color: "#0ea5e9", yAxis: 1 },
      { name: "日射量 (日合計, Wh/m²)", type: "column", data: solarDailyWh.map((v) => (v === null ? null : Number(v))), color: "#fbbf24", yAxis: 2 },
      { name: "平均風速 (日平均, m/s)", type: "line", data: windDaily.map((v) => (v === undefined ? null : Number(v))), color: "#22c55e", yAxis: 3, dashStyle: "ShortDash" },
    ],
    legend: { align: "center" },
    credits: { enabled: false },
  };

  dailyChart = updateChartInstance(dailyChart, "chart-daily", dailyConfig);

  const hourly = openMeteo?.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];

  const renderWeekRange = (startOffset = 0, endOffset = 24) => {
    const baseIndex = findStartIndex(times, lastUpdateAt);
    const available = Math.max(times.length - baseIndex, 0);
    const sliderMax = Math.max(available - 1, 0);

    const clampedStart = Math.min(Math.max(startOffset, 0), sliderMax);
    let clampedEnd = Math.min(Math.max(endOffset, clampedStart + 1), available);
    if (clampedEnd <= clampedStart) {
      clampedEnd = Math.min(clampedStart + 1, available);
    }

    const sliceStart = baseIndex + clampedStart;
    const sliceEnd = baseIndex + clampedEnd;

    const sliceTimes = times.slice(sliceStart, sliceEnd);
    const weekTemps = Array.isArray(hourly.temperature_2m)
      ? hourly.temperature_2m.slice(sliceStart, sliceEnd)
      : [];
    const weekPrecip = Array.isArray(hourly.precipitation)
      ? hourly.precipitation.slice(sliceStart, sliceEnd)
      : [];
    const weekWind = Array.isArray(hourly.windspeed_10m)
      ? hourly.windspeed_10m.slice(sliceStart, sliceEnd)
      : [];
    const weekRadiation = Array.isArray(hourly.shortwave_radiation)
      ? hourly.shortwave_radiation.slice(sliceStart, sliceEnd)
      : [];

    const categories = sliceTimes.map((value) => formatDateTime(value));

    const weekConfig = {
      chart: { zoomType: "x" },
      title: { text: "1週間先までの1時間ごと (開始/終了を調整できます)" },
      xAxis: { categories, labels: { rotation: -45 } },
      yAxis: [
        { title: { text: "気温 (℃)" } },
        { title: { text: "降水量 (mm)" }, opposite: true },
        { title: { text: "日射量 (Wh/m²)" }, opposite: true },
        { title: { text: "風速 (m/s)" }, opposite: true },
      ],
      tooltip: { shared: true },
      series: [
        { name: "気温", type: "line", data: weekTemps.map((v) => (v === undefined ? null : Number(v))), color: "#f97316" },
        { name: "降水量", type: "column", data: weekPrecip.map((v) => (v === undefined ? null : Number(v))), color: "#0ea5e9", yAxis: 1 },
        { name: "風速", type: "line", dashStyle: "ShortDash", data: weekWind.map((v) => (v === undefined ? null : Number(v))), color: "#22c55e", yAxis: 3 },
        { name: "日射量", type: "line", data: weekRadiation.map((v) => (v === undefined ? null : Number(v))), color: "#fbbf24", yAxis: 2 },
      ],
      legend: { align: "center" },
      credits: { enabled: false },
    };

    weekChart = updateChartInstance(weekChart, "chart-week", weekConfig);

    if (weekStartSlider && weekEndSlider) {
      weekStartSlider.max = sliderMax;
      weekEndSlider.max = available;
      weekStartSlider.value = clampedStart;
      weekEndSlider.value = clampedEnd;
    }
    if (weekRangeLabel && sliceTimes.length) {
      weekRangeLabel.textContent = `${formatDateTime(sliceTimes[0])} 〜 ${formatDateTime(sliceTimes[sliceTimes.length - 1])} (${sliceTimes.length}時間)`;
    }
  };

  const initialStart = Number(weekStartSlider?.value ?? 0);
  const initialEnd = Number(weekEndSlider?.value ?? 24);
  renderWeekRange(initialStart, initialEnd);

  const handleWeekSliderChange = () => {
    const start = Number(weekStartSlider?.value ?? 0);
    const end = Number(weekEndSlider?.value ?? start + 1);
    renderWeekRange(start, end);
  };

  if (weekStartSlider) {
    weekStartSlider.addEventListener("input", handleWeekSliderChange);
  }
  if (weekEndSlider) {
    weekEndSlider.addEventListener("input", handleWeekSliderChange);
  }
};

function destroyCharts() {
  [dailyChart, weekChart].forEach((chart) => {
    if (chart) {
      chart.destroy();
    }
  });
  dailyChart = null;
  weekChart = null;
}

const initTabs = (container) => {
  const buttons = container.querySelectorAll("[data-tab-button]");
  const panels = container.querySelectorAll("[data-tab-panel]");
  if (!buttons.length || !panels.length) {
    return;
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.tabButton;
      buttons.forEach((btn) => btn.classList.toggle("active", btn === button));
      panels.forEach((panel) => panel.classList.toggle("active", panel.dataset.tabPanel === target));
    });
  });
};

const createForecastDetail = (openMeteo, office) => {
  if (!openMeteo) {
    return "<p class='muted'>予報データがありません。</p>";
  }

  const cards = buildForecastCards(openMeteo, lastUpdateAt);
  const hourlyTable = buildForecastTable(openMeteo, lastUpdateAt);
  const dailyTable = buildDailyTable(openMeteo, lastUpdateAt);
  const tableSummary = buildTableSummary(openMeteo, lastUpdateAt);
  const sourceTime = openMeteo?.current_weather?.time;

  return `
    <div class="detail-meta">
      <span>${office.label}</span>
      <span>更新: ${lastUpdateAt ? formatDateTime(lastUpdateAt) : "不明"}</span>
      ${sourceTime ? `<span>観測: ${formatDateTime(sourceTime)}</span>` : ""}
    </div>
    <section class="forecast-cards">
      ${cards.join("")}
    </section>
    <section>
      <div class="metric-hint">下の概要グラフは更新以降24時間の短期推移を示し、縦軸・横軸の単位も併記しています。</div>
      <div class="metric-section">
        ${buildMetricCards(openMeteo, lastUpdateAt)}
      </div>
    </section>
    <section class="tab-shell">
      <div class="tab-switcher">
        <button class="tab-button active" data-tab-button="charts">グラフ</button>
        <button class="tab-button" data-tab-button="tables">表</button>
      </div>
      <div class="tab-panels">
        <div class="tab-panel active" data-tab-panel="charts">
          <section class="chart-panel">
            <h3>Highcharts グラフ</h3>
            <p class="chart-hint">上段: スライダー範囲内の1時間値 (降水/日射は合計, 日射はWh/m²換算, 風速は瞬間値)。下段: 日次の最高/最低気温と降水(日合計mm)/日射(日合計Wh/m²)/平均風速(別軸表示)。</p>
            <div class="chart-grid chart-grid-main">
              <div class="chart-box chart-box-hourly">
                <h4>1週間先までの1時間ごと</h4>
                <div class="slider-row">
                  <span class="range-label">範囲: <span data-week-range>--</span></span>
                  <label class="slider-label">開始</label>
                  <input type="range" min="0" value="0" step="1" data-week-start />
                  <label class="slider-label">終了</label>
                  <input type="range" min="1" value="24" step="1" data-week-end />
                </div>
                <div id="chart-week"></div>
              </div>
              <div class="chart-box chart-box-daily">
                <h4>1週間先までの日次</h4>
                <div id="chart-daily"></div>
              </div>
            </div>
          </section>
        </div>
        <div class="tab-panel" data-tab-panel="tables">
          ${tableSummary}
          <section class="open-meteo-section">
            <h3>1週間先までの日次</h3>
            ${dailyTable}
          </section>
          <section class="open-meteo-section">
            <h3>1週間先までの1時間ごとの予報</h3>
            ${hourlyTable}
          </section>
        </div>
      </div>
    </section>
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
    const openMeteo = officeForecasts?.open_meteo;

    if (!office || !openMeteo) {
      detailTitle.textContent = office?.label ?? "データがありません";
      detailBody.innerHTML =
        "<p class='muted'>現在はこの官署の Open-Meteo データがありません。少し時間を空けて再読み込みしてください。</p>";
      return;
    }

    detailTitle.textContent = office.label;
    destroyCharts();
    detailBody.innerHTML = createForecastDetail(openMeteo, office);
    initTabs(detailBody);
    renderOpenMeteoCharts(openMeteo);
    const currentCode =
      openMeteo?.current_weather?.weathercode ??
      openMeteo?.hourly?.weathercode?.[findStartIndex(openMeteo?.hourly?.time, lastUpdateAt)] ??
      null;
    if (currentCode !== null && currentCode !== undefined) {
      applyWeatherTheme(Number(currentCode));
    }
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
      lastUpdateAt = payload.last_update ? parseDateValue(payload.last_update) : null;
      lastUpdateEl.textContent = formatDateTime(payload.last_update);
      schedulerHint.textContent = payload.next_run
        ? `次回更新予定: ${formatDateTime(payload.next_run)}`
        : "";
      statusEl.textContent = "最新情報";

      const offices = Object.values(payload.offices ?? {});
      offices.forEach((office) => {
        const marker = buildMarker(office);
        const officeForecasts = payload.forecasts?.[office.id];
        const openMeteo = officeForecasts?.open_meteo;
        const times = Array.isArray(openMeteo?.hourly?.time) ? openMeteo.hourly.time : [];
        const codes = Array.isArray(openMeteo?.hourly?.weathercode) ? openMeteo.hourly.weathercode : [];
        const startIndex = findStartIndex(times, payload.last_update);
        const previewCode = openMeteo?.current_weather?.weathercode ?? codes[startIndex];
        const previewWeather = getWeatherDescriptionFromCode(previewCode);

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
