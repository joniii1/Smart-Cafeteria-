const { aggregateDailyDemand, getDailyDemand } = require("../services/demand.service");

async function listDailyDemand(req, res) {
  const limit = req.query.limit || 80;
  const rows = await getDailyDemand(limit);

  res.json({ data: rows });
}

async function aggregate(_req, res) {
  const result = await aggregateDailyDemand();

  res.status(201).json({
    data: result,
    message: "Daily demand aggregated successfully.",
  });
}

module.exports = {
  listDailyDemand,
  aggregate,
};
