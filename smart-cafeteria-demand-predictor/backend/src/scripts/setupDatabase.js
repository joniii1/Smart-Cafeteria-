require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function setupDatabase() {
  const schemaPath = path.join(__dirname, "..", "models", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    port: Number(process.env.DB_PORT || 3306),
    multipleStatements: true,
  });

  await connection.query(schema);
  await connection.end();

  console.log("Database smart_cafeteria is ready.");
}

setupDatabase().catch((error) => {
  console.error("Database setup failed:", error.message);
  process.exit(1);
});
