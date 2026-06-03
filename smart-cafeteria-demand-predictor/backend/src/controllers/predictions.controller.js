const { addDays, toDateKey } = require("../services/date.service");
const { generatePredictions, getPredictions } = require("../services/prediction.service");

async function listPredictions(req, res) {
  const targetDate = req.query.date || addDays(toDateKey(), 1);
  const predictions = await getPredictions(targetDate);

  res.json({
    data: predictions,
    meta: {
      target_date: targetDate,
    },
  });
}

async function generate(req, res) {
  const includeBacktest = req.body.includeBacktest !== false;
  const result = await generatePredictions({ includeBacktest });

  res.status(201).json({
    data: result.predictions,
    meta: {
      target_date: result.target_date,
      generated: result.generated,
      backtest_count: result.backtest_count,
    },
    message: "Demand predictions generated successfully.",
  });
}

module.exports = {
  listPredictions,
  generate,
};
