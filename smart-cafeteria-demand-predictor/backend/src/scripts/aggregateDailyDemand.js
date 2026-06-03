require("dotenv").config();

const { pool } = require("../config/db");
const { aggregateDailyDemand } = require("../services/demand.service");

async function main() {
  const result = await aggregateDailyDemand();
  console.log("Daily demand aggregation complete:");
  console.log(JSON.stringify(result, null, 2));
  await pool.end();
}

main().catch(async (error) => {
  console.error("Aggregation failed:", error.message);
  await pool.end();
  process.exit(1);
});
