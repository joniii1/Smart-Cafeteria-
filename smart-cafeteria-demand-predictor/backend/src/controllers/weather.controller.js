const {
  fetchAndStoreWeather,
  getTodayWeather,
  weatherDemandMessage,
} = require("../services/weather.service");

async function todayWeather(_req, res) {
  const weather = await getTodayWeather();

  res.json({
    data: weather,
    message: weatherDemandMessage(weather),
  });
}

async function fetchWeather(req, res) {
  const city = req.body.city || process.env.WEATHER_CITY || "Pristina";
  const records = await fetchAndStoreWeather(city);

  res.json({
    data: records,
    message: records.some((record) => record.source === "mock")
      ? "Weather API key missing or unavailable; realistic mock weather was stored."
      : "Weather fetched from OpenWeatherMap and stored.",
  });
}

module.exports = {
  todayWeather,
  fetchWeather,
};
