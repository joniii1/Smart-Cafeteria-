const { dashboardSummary } = require("../services/analytics.service");

async function summary(_req, res) {
  const data = await dashboardSummary();

  res.json(data);
}

module.exports = {
  summary,
};
