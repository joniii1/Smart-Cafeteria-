require("dotenv").config();

const { pool } = require("../config/db");
const { generatePredictions } = require("../services/prediction.service");

async function main() {
  const result = await generatePredictions({ includeBacktest: true });
  console.log("Predictions generated:");
  console.log(JSON.stringify(result, null, 2));
  await pool.end();
}

main().catch(async (error) => {
  console.error("Prediction generation failed:", error.message);
  await pool.end();
  process.exit(1);
});
