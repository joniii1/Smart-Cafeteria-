const { pool } = require("../config/db");
const { addDays, toDateKey, parseDateKey } = require("./date.service");

const WEATHER_MODEL_CITY = process.env.WEATHER_CITY || "Pristina";

function normalizeCondition(condition = "Clear") {
  const value = String(condition).toLowerCase();

  if (value.includes("rain") || value.includes("drizzle")) return "Rain";
  if (value.includes("storm") || value.includes("thunder")) return "Storm";
  if (value.includes("snow")) return "Snow";
  if (value.includes("cloud")) return "Clouds";
  if (value.includes("mist") || value.includes("fog") || value.includes("haze")) return "Fog";
  return "Clear";
}

function deterministicNoise(seed) {
  const value = Math.sin(seed * 9999) * 10000;
  return value - Math.floor(value);
}

function getMockWeather(dateKey = toDateKey(), city = WEATHER_MODEL_CITY) {
  const date = parseDateKey(dateKey);
  const dayOfYear = Math.floor(
    (date - new Date(date.getFullYear(), 0, 0)) / 86400000
  );
  const seasonalBase = 15 + 12 * Math.sin(((dayOfYear - 90) / 365) * Math.PI * 2);
  const variance = deterministicNoise(dayOfYear + city.length) * 6 - 3;
  const temperature = Number((seasonalBase + variance).toFixed(1));
  const rainSeed = deterministicNoise(dayOfYear * 2.7);
  const condition =
    rainSeed > 0.82 ? "Rain" : rainSeed > 0.68 ? "Clouds" : rainSeed > 0.6 ? "Fog" : "Clear";
  const rainProbability =
    condition === "Rain" ? 58 + Math.round(rainSeed * 30) : condition === "Clouds" ? 24 : 8;

  return {
    date: dateKey,
    city,
    temperature,
    humidity: Math.round(45 + deterministicNoise(dayOfYear * 1.31) * 35),
    weather_condition: condition,
    rain_probability: Number(rainProbability.toFixed(2)),
    source: "mock",
  };
}

async function saveWeatherRecord(record) {
  await pool.query(
    `INSERT INTO weather_logs
      (date, city, temperature, humidity, weather_condition, rain_probability)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      temperature = VALUES(temperature),
      humidity = VALUES(humidity),
      weather_condition = VALUES(weather_condition),
      rain_probability = VALUES(rain_probability),
      fetched_at = CURRENT_TIMESTAMP`,
    [
      record.date,
      record.city,
      record.temperature,
      record.humidity,
      record.weather_condition,
      record.rain_probability,
    ]
  );
}

async function findWeatherByDate(dateKey, city = WEATHER_MODEL_CITY) {
  const [rows] = await pool.query(
    `SELECT id, date, city, temperature, humidity, weather_condition, rain_probability, fetched_at
     FROM weather_logs
     WHERE date = ? AND city = ?
     LIMIT 1`,
    [dateKey, city]
  );

  return rows[0] || null;
}

function mapOpenWeatherCurrent(payload, dateKey, city) {
  return {
    date: dateKey,
    city,
    temperature: Number(payload.main?.temp ?? 18),
    humidity: Number(payload.main?.humidity ?? 55),
    weather_condition: normalizeCondition(payload.weather?.[0]?.main),
    rain_probability:
      payload.rain || payload.weather?.[0]?.main?.toLowerCase().includes("rain") ? 65 : 12,
    source: "openweathermap",
  };
}

function mapOpenWeatherForecast(payload, targetDateKey, city) {
  const target = `${targetDateKey} 12:00:00`;
  const list = payload.list || [];
  const selected =
    list.find((item) => item.dt_txt === target) ||
    list.find((item) => item.dt_txt?.startsWith(targetDateKey)) ||
    list[0];

  if (!selected) {
    return getMockWeather(targetDateKey, city);
  }

  return {
    date: targetDateKey,
    city,
    temperature: Number(selected.main?.temp ?? 18),
    humidity: Number(selected.main?.humidity ?? 55),
    weather_condition: normalizeCondition(selected.weather?.[0]?.main),
    rain_probability: Number(((selected.pop ?? 0.12) * 100).toFixed(2)),
    source: "openweathermap",
  };
}

async function fetchFromOpenWeather(city = WEATHER_MODEL_CITY) {
  const apiKey = process.env.WEATHER_API_KEY;

  if (!apiKey) {
    return null;
  }

  const todayKey = toDateKey();
  const tomorrowKey = addDays(todayKey, 1);
  const encodedCity = encodeURIComponent(city);
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodedCity}&appid=${apiKey}&units=metric`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodedCity}&appid=${apiKey}&units=metric`;

  const [currentResponse, forecastResponse] = await Promise.all([
    fetch(currentUrl),
    fetch(forecastUrl),
  ]);

  if (!currentResponse.ok || !forecastResponse.ok) {
    throw new Error("OpenWeatherMap request failed. Using local weather fallback.");
  }

  const [currentPayload, forecastPayload] = await Promise.all([
    currentResponse.json(),
    forecastResponse.json(),
  ]);

  return [
    mapOpenWeatherCurrent(currentPayload, todayKey, city),
    mapOpenWeatherForecast(forecastPayload, tomorrowKey, city),
  ];
}

async function fetchAndStoreWeather(city = WEATHER_MODEL_CITY) {
  let records;

  try {
    records = await fetchFromOpenWeather(city);
  } catch (error) {
    console.warn(error.message);
  }

  if (!records) {
    const todayKey = toDateKey();
    records = [getMockWeather(todayKey, city), getMockWeather(addDays(todayKey, 1), city)];
  }

  for (const record of records) {
    await saveWeatherRecord(record);
  }

  return records;
}

async function ensureWeatherForDate(dateKey, city = WEATHER_MODEL_CITY) {
  const existing = await findWeatherByDate(dateKey, city);

  if (existing) {
    return existing;
  }

  const mockWeather = getMockWeather(dateKey, city);
  await saveWeatherRecord(mockWeather);
  return findWeatherByDate(dateKey, city);
}

async function getTodayWeather(city = WEATHER_MODEL_CITY) {
  return ensureWeatherForDate(toDateKey(), city);
}

function weatherDemandMessage(weather) {
  if (!weather) {
    return "Weather data is not available yet, so demand predictions are using historical demand patterns.";
  }

  const condition = String(weather.weather_condition || "").toLowerCase();
  const temperature = Number(weather.temperature);

  if (condition.includes("rain")) {
    return "Rain usually softens walk-in demand, while hot drinks tend to stay resilient.";
  }

  if (temperature >= 27) {
    return "Warmer weather is expected to lift cold drink demand and reduce some hot drink orders.";
  }

  if (temperature <= 8) {
    return "Cold weather typically increases coffee demand and favors warm lunch items.";
  }

  return "Weather is stable, so day-of-week and recent demand trends have the strongest impact.";
}

module.exports = {
  fetchAndStoreWeather,
  ensureWeatherForDate,
  findWeatherByDate,
  getTodayWeather,
  getMockWeather,
  saveWeatherRecord,
  weatherDemandMessage,
  normalizeCondition,
};
