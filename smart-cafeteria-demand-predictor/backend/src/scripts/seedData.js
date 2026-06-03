require("dotenv").config();

const { pool } = require("../config/db");
const { seedDemoData } = require("../services/seed.service");

async function main() {
  const result = await seedDemoData();
  console.log("Seed complete:");
  console.log(JSON.stringify(result, null, 2));
  await pool.end();
}

main().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await pool.end();
  process.exit(1);
});
