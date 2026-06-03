const { pool } = require("../config/db");
const { dayOfWeek, isWeekend, specialEventForDate } = require("./date.service");
const { ensureWeatherForDate } = require("./weather.service");

async function aggregateDate(dateKey) {
  const weather = await ensureWeatherForDate(dateKey);
  const [salesRows] = await pool.query(
    `SELECT
        DATE(s.sold_at) AS date,
        s.product_id,
        SUM(s.quantity) AS total_quantity,
        SUM(s.total_price) AS total_revenue
     FROM sales s
     WHERE DATE(s.sold_at) = ?
     GROUP BY DATE(s.sold_at), s.product_id`,
    [dateKey]
  );

  await pool.query("DELETE FROM daily_demand WHERE date = ?", [dateKey]);

  if (!salesRows.length) {
    return 0;
  }

  const rows = salesRows.map((row) => [
    dateKey,
    row.product_id,
    Number(row.total_quantity),
    Number(row.total_revenue),
    dayOfWeek(dateKey),
    isWeekend(dateKey),
    specialEventForDate(dateKey),
    weather?.weather_condition || null,
    weather?.temperature ?? null,
  ]);

  await pool.query(
    `INSERT INTO daily_demand
      (date, product_id, total_quantity, total_revenue, day_of_week, is_weekend, special_event, weather_condition, temperature)
     VALUES ?`,
    [rows]
  );

  return rows.length;
}

async function aggregateDailyDemand() {
  const [dates] = await pool.query(
    `SELECT DISTINCT DATE(sold_at) AS date
     FROM sales
     ORDER BY date ASC`
  );

  await pool.query("DELETE FROM daily_demand");

  let insertedRows = 0;

  for (const row of dates) {
    insertedRows += await aggregateDate(row.date);
  }

  return {
    days: dates.length,
    rows: insertedRows,
  };
}

async function getDailyDemand(limit = 60) {
  const [rows] = await pool.query(
    `SELECT
        dd.id,
        dd.date,
        dd.product_id,
        p.name AS product_name,
        p.category,
        dd.total_quantity,
        dd.total_revenue,
        dd.day_of_week,
        dd.is_weekend,
        dd.special_event,
        dd.weather_condition,
        dd.temperature
     FROM daily_demand dd
     JOIN products p ON p.id = dd.product_id
     ORDER BY dd.date DESC, dd.total_quantity DESC
     LIMIT ?`,
    [Number(limit)]
  );

  return rows;
}

module.exports = {
  aggregateDate,
  aggregateDailyDemand,
  getDailyDemand,
};
