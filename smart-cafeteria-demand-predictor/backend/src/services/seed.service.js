const { pool } = require("../config/db");
const {
  addDays,
  dateTimeForSale,
  dayOfWeek,
  isWeekend,
  specialEventForDate,
  toDateKey,
} = require("./date.service");
const { aggregateDailyDemand } = require("./demand.service");
const { getMockWeather, saveWeatherRecord } = require("./weather.service");

const DEMO_PRODUCTS = [
  { name: "Burger", category: "Main Course", price: 4.5 },
  { name: "Sandwich", category: "Grab & Go", price: 3.8 },
  { name: "Coffee", category: "Beverage", price: 1.6 },
  { name: "Salad", category: "Healthy", price: 4.2 },
  { name: "Pizza", category: "Main Course", price: 5.0 },
  { name: "Water", category: "Beverage", price: 1.0 },
  { name: "Coke", category: "Beverage", price: 1.4 },
];

function createRng(seed = 42) {
  let state = seed;
  return function random() {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function demandBase(productName) {
  const name = productName.toLowerCase();
  if (name.includes("coffee")) return 96;
  if (name.includes("sandwich")) return 70;
  if (name.includes("burger")) return 55;
  if (name.includes("pizza")) return 52;
  if (name.includes("salad")) return 38;
  if (name.includes("water")) return 84;
  if (name.includes("coke")) return 58;
  return 35;
}

function weekdayFactor(productName, dateKey) {
  const day = dayOfWeek(dateKey);
  const name = productName.toLowerCase();
  let factor = 1;

  if (isWeekend(dateKey)) {
    factor *= 0.35;
  }

  if (day === 1) {
    if (name.includes("coffee")) factor *= 1.12;
    if (name.includes("salad")) factor *= 1.08;
  }

  if (day === 5) {
    if (name.includes("pizza") || name.includes("burger") || name.includes("coke")) factor *= 1.1;
    if (name.includes("salad")) factor *= 0.92;
  }

  if (day === 3 && name.includes("sandwich")) {
    factor *= 1.06;
  }

  return factor;
}

function weatherFactor(productName, weather) {
  const name = productName.toLowerCase();
  const condition = weather.weather_condition.toLowerCase();
  const temperature = Number(weather.temperature);
  let factor = 1;

  if (name.includes("coffee")) {
    if (temperature <= 8) factor *= 1.16;
    if (temperature >= 28) factor *= 0.9;
    if (condition.includes("rain")) factor *= 1.06;
  }

  if (name.includes("water") || name.includes("coke")) {
    if (temperature >= 24) factor *= 1.16;
    if (temperature >= 30) factor *= 1.12;
    if (condition.includes("rain")) factor *= 0.9;
  }

  if (name.includes("salad")) {
    if (temperature >= 21) factor *= 1.12;
    if (condition.includes("rain")) factor *= 0.92;
  }

  if (name.includes("burger") || name.includes("sandwich") || name.includes("pizza")) {
    if (condition.includes("rain")) factor *= 0.93;
  }

  return factor;
}

function eventFactor(productName, dateKey) {
  const event = specialEventForDate(dateKey);
  const name = productName.toLowerCase();

  if (event === "Exam Week") {
    if (name.includes("coffee")) return 1.28;
    if (name.includes("sandwich") || name.includes("water") || name.includes("coke")) return 1.11;
    return 1.04;
  }

  if (event === "Spring Orientation") {
    if (name.includes("pizza") || name.includes("burger")) return 1.12;
    return 1.06;
  }

  return 1;
}

function dailyQuantity(product, dateKey, weather, rng) {
  const randomFactor = 0.86 + rng() * 0.3;
  const examSpike = specialEventForDate(dateKey) === "Exam Week" ? 1 + rng() * 0.08 : 1;
  const quantity =
    demandBase(product.name) *
    weekdayFactor(product.name, dateKey) *
    weatherFactor(product.name, weather) *
    eventFactor(product.name, dateKey) *
    randomFactor *
    examSpike;

  return Math.max(isWeekend(dateKey) ? 3 : 8, Math.round(quantity));
}

function weightedHour(productName, rng) {
  const name = productName.toLowerCase();

  if (name.includes("coffee")) {
    if (rng() < 0.7) return 7 + Math.floor(rng() * 4);
    return 13 + Math.floor(rng() * 3);
  }

  if (name.includes("burger") || name.includes("sandwich") || name.includes("pizza") || name.includes("salad")) {
    if (rng() < 0.82) return 11 + Math.floor(rng() * 3);
    return 9 + Math.floor(rng() * 7);
  }

  if (name.includes("water") || name.includes("coke")) {
    if (rng() < 0.55) return 11 + Math.floor(rng() * 5);
    return 8 + Math.floor(rng() * 9);
  }

  return 9 + Math.floor(rng() * 8);
}

function splitIntoTransactions(quantity, rng) {
  const transactions = [];
  let remaining = quantity;

  while (remaining > 0) {
    const roll = rng();
    const requested = roll > 0.96 ? 4 : roll > 0.86 ? 3 : roll > 0.64 ? 2 : 1;
    const units = Math.min(remaining, requested);
    transactions.push(units);
    remaining -= units;
  }

  return transactions;
}

async function resetDemoTables() {
  await pool.query("SET FOREIGN_KEY_CHECKS = 0");
  await pool.query("DELETE FROM predictions");
  await pool.query("DELETE FROM daily_demand");
  await pool.query("DELETE FROM sales");
  await pool.query("DELETE FROM weather_logs");
  await pool.query("DELETE FROM products");
  await pool.query("ALTER TABLE predictions AUTO_INCREMENT = 1");
  await pool.query("ALTER TABLE daily_demand AUTO_INCREMENT = 1");
  await pool.query("ALTER TABLE sales AUTO_INCREMENT = 1");
  await pool.query("ALTER TABLE weather_logs AUTO_INCREMENT = 1");
  await pool.query("ALTER TABLE products AUTO_INCREMENT = 1");
  await pool.query("SET FOREIGN_KEY_CHECKS = 1");
}

async function seedProducts() {
  const rows = DEMO_PRODUCTS.map((product) => [
    product.name,
    product.category,
    product.price,
    true,
  ]);

  await pool.query(
    "INSERT INTO products (name, category, price, active) VALUES ?",
    [rows]
  );

  const [products] = await pool.query(
    "SELECT id, name, category, price FROM products ORDER BY id ASC"
  );
  return products;
}

async function insertSalesInChunks(rows, chunkSize = 1000) {
  let inserted = 0;

  for (let index = 0; index < rows.length; index += chunkSize) {
    const chunk = rows.slice(index, index + chunkSize);
    await pool.query(
      `INSERT INTO sales
        (product_id, quantity, unit_price, total_price, sold_at, source)
       VALUES ?`,
      [chunk]
    );
    inserted += chunk.length;
  }

  return inserted;
}

async function seedDemoData(options = {}) {
  const rng = createRng(options.seed || 20260603);
  const days = Number(options.days || 180);
  const city = process.env.WEATHER_CITY || "Pristina";
  const todayKey = toDateKey();
  const startDateKey = addDays(todayKey, -(days - 1));

  await resetDemoTables();
  const products = await seedProducts();

  const salesRows = [];
  const weatherRecords = [];

  for (let offset = 0; offset < days; offset += 1) {
    const dateKey = addDays(startDateKey, offset);
    const weather = getMockWeather(dateKey, city);
    weatherRecords.push(weather);
    await saveWeatherRecord(weather);

    for (const product of products) {
      const quantity = dailyQuantity(product, dateKey, weather, rng);
      const transactionQuantities = splitIntoTransactions(quantity, rng);

      for (const transactionQuantity of transactionQuantities) {
        const hour = weightedHour(product.name, rng);
        const minute = Math.floor(rng() * 60);
        const second = Math.floor(rng() * 60);
        const unitPrice = Number(product.price);
        const totalPrice = Number((unitPrice * transactionQuantity).toFixed(2));

        salesRows.push([
          product.id,
          transactionQuantity,
          unitPrice,
          totalPrice,
          dateTimeForSale(dateKey, hour, minute, second),
          "SEED_POS",
        ]);
      }
    }
  }

  const insertedSales = await insertSalesInChunks(salesRows);
  const demand = await aggregateDailyDemand();

  return {
    products: products.length,
    weather_logs: weatherRecords.length,
    sales: insertedSales,
    daily_demand_rows: demand.rows,
    date_range: {
      from: startDateKey,
      to: todayKey,
    },
    quality_note:
      insertedSales >= 10000
        ? "Seed data includes enough transaction volume for a conference demo."
        : "Seed data volume is below the target; increase the days option.",
  };
}

async function createSmallDemoSale(productId, quantity = 1) {
  const [products] = await pool.query(
    "SELECT id, price FROM products WHERE id = ? AND active = TRUE LIMIT 1",
    [productId]
  );

  if (!products.length) {
    const error = new Error("Product not found or inactive.");
    error.status = 404;
    throw error;
  }

  const product = products[0];
  const safeQuantity = clamp(Number(quantity), 1, 100);
  const totalPrice = Number((Number(product.price) * safeQuantity).toFixed(2));

  const [result] = await pool.query(
    `INSERT INTO sales
      (product_id, quantity, unit_price, total_price, sold_at, source)
     VALUES (?, ?, ?, ?, NOW(), 'POS')`,
    [product.id, safeQuantity, Number(product.price), totalPrice]
  );

  return result.insertId;
}

module.exports = {
  DEMO_PRODUCTS,
  seedDemoData,
  createSmallDemoSale,
};
