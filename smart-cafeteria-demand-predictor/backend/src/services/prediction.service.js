const { pool } = require("../config/db");
const {
  addDays,
  dayOfWeek,
  isWeekend,
  specialEventForDate,
  toDateKey,
} = require("./date.service");
const { ensureWeatherForDate } = require("./weather.service");

const MODEL_NAME = "explainable-demand-v1";

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length;
}

function standardDeviation(values) {
  if (values.length < 2) return 0;
  const mean = average(values);
  const variance =
    values.reduce((sum, value) => sum + (Number(value) - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function categoryBase(product) {
  const name = product.name.toLowerCase();
  if (name.includes("coffee")) return 82;
  if (name.includes("sandwich")) return 58;
  if (name.includes("burger")) return 45;
  if (name.includes("pizza")) return 43;
  if (name.includes("salad")) return 32;
  if (name.includes("water")) return 72;
  if (name.includes("coke")) return 50;
  return 35;
}

function weatherAdjustment(product, weather) {
  const name = product.name.toLowerCase();
  const condition = String(weather?.weather_condition || "").toLowerCase();
  const temperature = Number(weather?.temperature ?? 18);
  let multiplier = 1;
  const reasons = [];

  if (name.includes("coffee")) {
    if (temperature <= 8) {
      multiplier *= 1.1;
      reasons.push("cold weather supports hot drink demand");
    }
    if (temperature >= 28) {
      multiplier *= 0.93;
      reasons.push("hot weather slightly reduces hot drink demand");
    }
    if (condition.includes("rain")) {
      multiplier *= 1.06;
      reasons.push("rain keeps coffee demand resilient");
    }
  }

  if (name.includes("water") || name.includes("coke")) {
    if (temperature >= 25) {
      multiplier *= 1.18;
      reasons.push("warm weather increases cold drink demand");
    }
    if (temperature >= 31) {
      multiplier *= 1.08;
      reasons.push("very hot weather adds an extra cold drink lift");
    }
    if (condition.includes("rain")) {
      multiplier *= 0.91;
      reasons.push("rain reduces impulse drink purchases");
    }
  }

  if (name.includes("salad")) {
    if (temperature >= 22) {
      multiplier *= 1.09;
      reasons.push("mild warm weather helps lighter meal demand");
    }
    if (condition.includes("rain")) {
      multiplier *= 0.94;
      reasons.push("rain softens salad demand");
    }
  }

  if (name.includes("burger") || name.includes("sandwich") || name.includes("pizza")) {
    if (condition.includes("rain")) {
      multiplier *= 0.95;
      reasons.push("rain slightly reduces lunch foot traffic");
    }
  }

  return { multiplier, reasons };
}

function eventAdjustment(product, specialEvent) {
  if (!specialEvent) {
    return { multiplier: 1, reason: null };
  }

  const name = product.name.toLowerCase();

  if (specialEvent === "Exam Week" && name.includes("coffee")) {
    return { multiplier: 1.24, reason: "Exam Week usually increases coffee demand" };
  }

  if (
    specialEvent === "Exam Week" &&
    (name.includes("sandwich") || name.includes("water") || name.includes("coke"))
  ) {
    return { multiplier: 1.08, reason: "Exam Week increases quick purchase demand" };
  }

  return { multiplier: 1.03, reason: `${specialEvent} adds light demand pressure` };
}

function weekdayAdjustment(targetDateKey, history) {
  const targetDow = dayOfWeek(targetDateKey);
  const sameDow = history.filter((row) => Number(row.day_of_week) === targetDow);
  const sameDowAverage = average(sameDow.map((row) => row.total_quantity));
  const allAverage = average(history.map((row) => row.total_quantity));

  if (!sameDowAverage || !allAverage) {
    return { sameDowAverage, ratio: isWeekend(targetDateKey) ? 0.65 : 1 };
  }

  return {
    sameDowAverage,
    ratio: clamp(sameDowAverage / allAverage, 0.65, 1.28),
  };
}

function recentTrend(history) {
  const recent = history.slice(-7);
  const recentAverage = average(recent.map((row) => row.total_quantity));
  const allAverage = average(history.map((row) => row.total_quantity));

  if (!recentAverage || !allAverage) {
    return { recentAverage, ratio: 1 };
  }

  return {
    recentAverage,
    ratio: clamp(recentAverage / allAverage, 0.86, 1.16),
  };
}

function confidenceScore(history, prediction) {
  const quantities = history.map((row) => Number(row.total_quantity));
  const mean = average(quantities);
  const volatility = mean > 0 ? standardDeviation(quantities) / mean : 0.8;
  const sampleScore = clamp(history.length / 90, 0, 1) * 20;
  const volatilityPenalty = clamp(volatility * 18, 0, 26);
  const scalePenalty = prediction < 8 ? 6 : 0;

  return Number(clamp(63 + sampleScore - volatilityPenalty - scalePenalty, 60, 95).toFixed(2));
}

function recommendationFor(product, predictedQuantity, confidence, reasons) {
  const productLabel = product.name.toLowerCase().includes("coffee")
    ? "cups of coffee"
    : `${product.name.toLowerCase()} portions`;
  const confidenceLabel =
    confidence >= 85 ? "High confidence" : confidence >= 72 ? "Medium confidence" : "Watch closely";
  const reasonText = reasons.length ? ` ${reasons.slice(0, 2).join("; ")}.` : "";

  return `${confidenceLabel}: prepare about ${predictedQuantity} ${productLabel} for tomorrow.${reasonText}`;
}

async function getActiveProducts() {
  const [products] = await pool.query(
    "SELECT id, name, category, price, active, created_at FROM products WHERE active = TRUE ORDER BY category, name"
  );
  return products;
}

async function historyForProduct(productId, targetDateKey) {
  const [rows] = await pool.query(
    `SELECT
        date,
        total_quantity,
        total_revenue,
        day_of_week,
        is_weekend,
        special_event,
        weather_condition,
        temperature
     FROM daily_demand
     WHERE product_id = ? AND date < ?
     ORDER BY date ASC`,
    [productId, targetDateKey]
  );

  return rows;
}

async function predictProduct(product, targetDateKey) {
  const history = await historyForProduct(product.id, targetDateKey);
  const weather = await ensureWeatherForDate(targetDateKey);
  const quantities = history.map((row) => Number(row.total_quantity));
  const allAverage = average(quantities) || categoryBase(product);
  const weekday = weekdayAdjustment(targetDateKey, history);
  const trend = recentTrend(history);
  const specialEvent = specialEventForDate(targetDateKey);
  const weatherImpact = weatherAdjustment(product, weather);
  const eventImpact = eventAdjustment(product, specialEvent);
  const blendedBase =
    (weekday.sameDowAverage || allAverage) * 0.48 +
    allAverage * 0.34 +
    (trend.recentAverage || allAverage) * 0.18;
  const adjusted =
    blendedBase *
    weekday.ratio *
    trend.ratio *
    weatherImpact.multiplier *
    eventImpact.multiplier;
  const predictedQuantity = Math.max(1, Math.round(adjusted));
  const confidence = confidenceScore(history, predictedQuantity);
  const reasons = [
    eventImpact.reason,
    ...weatherImpact.reasons,
    trend.ratio > 1.05 ? "recent 7-day trend is rising" : null,
    trend.ratio < 0.95 ? "recent 7-day trend is cooling" : null,
  ].filter(Boolean);

  return {
    date: targetDateKey,
    product_id: product.id,
    product_name: product.name,
    category: product.category,
    predicted_quantity: predictedQuantity,
    confidence,
    model_name: MODEL_NAME,
    recommendation_text: recommendationFor(product, predictedQuantity, confidence, reasons),
  };
}

async function savePrediction(prediction) {
  await pool.query(
    `INSERT INTO predictions
      (date, product_id, predicted_quantity, confidence, model_name, recommendation_text)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      predicted_quantity = VALUES(predicted_quantity),
      confidence = VALUES(confidence),
      recommendation_text = VALUES(recommendation_text),
      created_at = CURRENT_TIMESTAMP`,
    [
      prediction.date,
      prediction.product_id,
      prediction.predicted_quantity,
      prediction.confidence,
      prediction.model_name,
      prediction.recommendation_text,
    ]
  );
}

async function generatePredictions(options = {}) {
  const todayKey = toDateKey();
  const tomorrowKey = addDays(todayKey, 1);
  const products = await getActiveProducts();
  const targetDates = options.includeBacktest
    ? [
        ...Array.from({ length: 14 }, (_value, index) => addDays(todayKey, index - 13)),
        tomorrowKey,
      ]
    : [options.targetDate || tomorrowKey];
  const predictions = [];

  for (const dateKey of targetDates) {
    await ensureWeatherForDate(dateKey);

    for (const product of products) {
      const prediction = await predictProduct(product, dateKey);
      await savePrediction(prediction);
      predictions.push(prediction);
    }
  }

  return {
    target_date: tomorrowKey,
    generated: predictions.length,
    predictions: predictions.filter((prediction) => prediction.date === tomorrowKey),
    backtest_count: predictions.length - products.length,
  };
}

async function getPredictions(dateKey = addDays(toDateKey(), 1)) {
  const [rows] = await pool.query(
    `SELECT
        pr.id,
        pr.date,
        pr.product_id,
        p.name AS product_name,
        p.category,
        p.price,
        pr.predicted_quantity,
        pr.confidence,
        pr.model_name,
        pr.recommendation_text,
        pr.created_at
     FROM predictions pr
     JOIN products p ON p.id = pr.product_id
     WHERE pr.date = ?
     ORDER BY pr.predicted_quantity DESC, p.name ASC`,
    [dateKey]
  );

  return rows;
}

module.exports = {
  MODEL_NAME,
  generatePredictions,
  getPredictions,
  predictProduct,
};
