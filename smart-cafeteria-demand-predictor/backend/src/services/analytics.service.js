const { pool } = require("../config/db");
const { addDays, toDateKey } = require("./date.service");
const { getTodayWeather, weatherDemandMessage } = require("./weather.service");

async function todaySalesSummary() {
  const [rows] = await pool.query(
    `SELECT
        COALESCE(SUM(quantity), 0) AS today_sales,
        COALESCE(SUM(total_price), 0) AS total_revenue,
        COUNT(*) AS transactions
     FROM sales
     WHERE DATE(sold_at) = CURDATE()`
  );

  return rows[0];
}

async function topProducts() {
  const [rows] = await pool.query(
    `SELECT
        p.id,
        p.name,
        p.category,
        COALESCE(SUM(s.quantity), 0) AS total_quantity,
        COALESCE(SUM(s.total_price), 0) AS revenue
     FROM sales s
     JOIN products p ON p.id = s.product_id
     WHERE s.sold_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     GROUP BY p.id, p.name, p.category
     ORDER BY total_quantity DESC
     LIMIT 5`
  );

  return rows;
}

async function monthlyTrend() {
  const [rows] = await pool.query(
    `SELECT
        DATE_FORMAT(sold_at, '%Y-%m') AS month,
        COALESCE(SUM(quantity), 0) AS quantity,
        COALESCE(SUM(total_price), 0) AS revenue
     FROM sales
     WHERE sold_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
     GROUP BY DATE_FORMAT(sold_at, '%Y-%m')
     ORDER BY month ASC`
  );

  return rows;
}

async function predictionVsActual() {
  const [rows] = await pool.query(
    `SELECT
        pr.date,
        p.name AS product_name,
        SUM(pr.predicted_quantity) AS predicted_quantity,
        COALESCE(SUM(dd.total_quantity), 0) AS actual_quantity
     FROM predictions pr
     JOIN products p ON p.id = pr.product_id
     LEFT JOIN daily_demand dd
        ON dd.product_id = pr.product_id
       AND dd.date = pr.date
     WHERE pr.date BETWEEN DATE_SUB(CURDATE(), INTERVAL 13 DAY) AND CURDATE()
     GROUP BY pr.date, p.name
     ORDER BY pr.date ASC, p.name ASC`
  );

  return rows;
}

async function predictionVsActualByDay() {
  const [rows] = await pool.query(
    `SELECT
        pr.date,
        SUM(pr.predicted_quantity) AS predicted_quantity,
        COALESCE(SUM(dd.total_quantity), 0) AS actual_quantity
     FROM predictions pr
     LEFT JOIN daily_demand dd
        ON dd.product_id = pr.product_id
       AND dd.date = pr.date
     WHERE pr.date BETWEEN DATE_SUB(CURDATE(), INTERVAL 13 DAY) AND CURDATE()
     GROUP BY pr.date
     ORDER BY pr.date ASC`
  );

  return rows;
}

async function tomorrowPredictions() {
  const tomorrowKey = addDays(toDateKey(), 1);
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
     ORDER BY pr.predicted_quantity DESC`,
    [tomorrowKey]
  );

  return rows;
}

async function revenueAnalytics() {
  const [rows] = await pool.query(
    `SELECT
        p.category,
        COALESCE(SUM(s.quantity), 0) AS quantity,
        COALESCE(SUM(s.total_price), 0) AS revenue
     FROM sales s
     JOIN products p ON p.id = s.product_id
     WHERE s.sold_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
     GROUP BY p.category
     ORDER BY revenue DESC`
  );

  return rows;
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + Number(value || 0), 0) / values.length;
}

function round(value, digits = 1) {
  return Number(Number(value || 0).toFixed(digits));
}

function buildForecastQuality(comparisonByDay, comparisonByProduct) {
  const rowsWithActuals = comparisonByDay.filter((row) => Number(row.actual_quantity) > 0);
  const absoluteErrors = rowsWithActuals.map((row) =>
    Math.abs(Number(row.predicted_quantity) - Number(row.actual_quantity))
  );
  const percentageErrors = rowsWithActuals.map((row) => {
    const actual = Number(row.actual_quantity);
    return Math.abs(Number(row.predicted_quantity) - actual) / actual;
  });
  const bias = average(
    rowsWithActuals.map((row) => Number(row.predicted_quantity) - Number(row.actual_quantity))
  );
  const mape = average(percentageErrors) * 100;
  const accuracy = Math.max(0, 100 - mape);

  const productMap = new Map();

  for (const row of comparisonByProduct) {
    if (Number(row.actual_quantity) <= 0) continue;

    const existing = productMap.get(row.product_name) || {
      product_name: row.product_name,
      predicted: 0,
      actual: 0,
    };

    existing.predicted += Number(row.predicted_quantity);
    existing.actual += Number(row.actual_quantity);
    productMap.set(row.product_name, existing);
  }

  const productAccuracy = [...productMap.values()]
    .map((row) => {
      const errorRate = row.actual > 0 ? Math.abs(row.predicted - row.actual) / row.actual : 1;
      return {
        product_name: row.product_name,
        predicted_quantity: Math.round(row.predicted),
        actual_quantity: Math.round(row.actual),
        accuracy: round(Math.max(0, 100 - errorRate * 100), 1),
      };
    })
    .sort((a, b) => b.accuracy - a.accuracy);

  return {
    accuracy: round(accuracy, 1),
    mean_absolute_error: round(average(absoluteErrors), 1),
    bias: round(bias, 1),
    days_evaluated: rowsWithActuals.length,
    label: accuracy >= 85 ? "Strong" : accuracy >= 72 ? "Stable" : "Needs monitoring",
    best_products: productAccuracy.slice(0, 3),
    watch_products: productAccuracy.slice(-3).reverse(),
  };
}

function preparationWindow(product) {
  const name = String(product.product_name || "").toLowerCase();
  const category = String(product.category || "").toLowerCase();

  if (name.includes("coffee")) return "Before morning rush";
  if (category.includes("beverage")) return "Stock chilled display before lunch";
  if (category.includes("grab")) return "Batch before 10:30";
  if (category.includes("main")) return "Stage ingredients before 11:00";
  if (category.includes("healthy")) return "Prepare fresh closer to lunch";
  return "Prepare before main service";
}

function buildInventoryPlan(predictions) {
  const rows = predictions.map((prediction) => {
    const confidence = Number(prediction.confidence || 0);
    const predictedQuantity = Number(prediction.predicted_quantity || 0);
    const bufferRate = confidence >= 85 ? 0.05 : confidence >= 72 ? 0.08 : 0.12;
    const prepQuantity = Math.ceil(predictedQuantity * (1 + bufferRate));
    const bufferUnits = prepQuantity - predictedQuantity;

    return {
      product_id: prediction.product_id,
      product_name: prediction.product_name,
      category: prediction.category,
      predicted_quantity: predictedQuantity,
      prep_quantity: prepQuantity,
      buffer_units: bufferUnits,
      buffer_rate: round(bufferRate * 100, 0),
      estimated_revenue: round(predictedQuantity * Number(prediction.price || 0), 2),
      confidence,
      prep_window: preparationWindow(prediction),
      risk_level:
        confidence < 70 || bufferUnits >= 12
          ? "High"
          : predictedQuantity >= 100 || confidence < 78
            ? "Medium"
            : "Low",
    };
  });

  return {
    total_predicted_units: rows.reduce((sum, row) => sum + row.predicted_quantity, 0),
    total_prep_units: rows.reduce((sum, row) => sum + row.prep_quantity, 0),
    total_buffer_units: rows.reduce((sum, row) => sum + row.buffer_units, 0),
    estimated_revenue: round(rows.reduce((sum, row) => sum + row.estimated_revenue, 0), 2),
    items: rows.sort((a, b) => b.predicted_quantity - a.predicted_quantity),
  };
}

function buildOperationalAlerts(today, predictions, weather, forecastQuality) {
  const alerts = [];
  const totalPredicted = predictions.reduce(
    (sum, prediction) => sum + Number(prediction.predicted_quantity || 0),
    0
  );
  const todaySales = Number(today.today_sales || 0);
  const lowConfidence = predictions.filter((prediction) => Number(prediction.confidence) < 72);
  const highDemand = predictions.filter((prediction) => Number(prediction.predicted_quantity) >= 100);
  const temperature = Number(weather?.temperature || 0);
  const condition = String(weather?.weather_condition || "").toLowerCase();

  if (highDemand.length) {
    alerts.push({
      severity: "medium",
      title: "High-volume prep required",
      message: `${highDemand.map((item) => item.product_name).join(", ")} forecast above 100 units.`,
    });
  }

  if (lowConfidence.length) {
    alerts.push({
      severity: "high",
      title: "Forecast needs staff review",
      message: `${lowConfidence.length} product forecasts have lower confidence because demand is more volatile.`,
    });
  }

  if (temperature >= 27) {
    alerts.push({
      severity: "medium",
      title: "Warm weather beverage lift",
      message: "Prioritize cold drink stock and check fridge capacity before lunch.",
    });
  }

  if (condition.includes("rain")) {
    alerts.push({
      severity: "low",
      title: "Rain traffic adjustment",
      message: "Lunch walk-ins may soften, but coffee demand should remain resilient.",
    });
  }

  if (todaySales > 0 && totalPredicted > todaySales * 1.12) {
    alerts.push({
      severity: "medium",
      title: "Tomorrow demand is above today",
      message: `Tomorrow forecast is ${Math.round(
        ((totalPredicted - todaySales) / todaySales) * 100
      )}% higher than today's current sales.`,
    });
  }

  if (forecastQuality.accuracy < 72) {
    alerts.push({
      severity: "high",
      title: "Model accuracy watch",
      message: "Recent backtest accuracy is below the target band. Review events and weather assumptions.",
    });
  }

  return alerts.slice(0, 5);
}

async function dashboardSummary() {
  const [today, top, trend, comparison, comparisonByDay, predictions, weather, revenue] =
    await Promise.all([
      todaySalesSummary(),
      topProducts(),
      monthlyTrend(),
      predictionVsActual(),
      predictionVsActualByDay(),
      tomorrowPredictions(),
      getTodayWeather(),
      revenueAnalytics(),
    ]);
  const forecastQuality = buildForecastQuality(comparisonByDay, comparison);
  const inventoryPlan = buildInventoryPlan(predictions);
  const operationalAlerts = buildOperationalAlerts(today, predictions, weather, forecastQuality);

  return {
    today_sales: Number(today.today_sales),
    total_revenue: Number(today.total_revenue),
    transactions: Number(today.transactions),
    tomorrow_predictions: predictions,
    top_products: top,
    monthly_trend: trend,
    prediction_vs_actual: comparison,
    prediction_vs_actual_by_day: comparisonByDay,
    revenue_by_category: revenue,
    forecast_quality: forecastQuality,
    inventory_plan: inventoryPlan,
    operational_alerts: operationalAlerts,
    model_explainability: {
      model_name: predictions[0]?.model_name || "explainable-demand-v1",
      objective: "Predict product-level cafeteria demand for the next service day.",
      signals: [
        "Product historical average",
        "Same day-of-week behavior",
        "Weekend pattern",
        "Weather condition",
        "Temperature",
        "Special events",
        "Recent 7-day demand trend",
      ],
      output: "Predicted quantity, confidence, preparation buffer, and kitchen recommendation.",
    },
    weather,
    weather_message: weatherDemandMessage(weather),
    waste_reduction_message:
      "Predictions help the kitchen prepare closer to expected demand, reducing overproduction while protecting against shortages.",
    system_status: {
      last_updated: new Date().toISOString(),
      target_prediction_date: addDays(toDateKey(), 1),
    },
  };
}

module.exports = {
  dashboardSummary,
  predictionVsActual,
  predictionVsActualByDay,
  monthlyTrend,
  revenueAnalytics,
  todaySalesSummary,
  topProducts,
  tomorrowPredictions,
};
