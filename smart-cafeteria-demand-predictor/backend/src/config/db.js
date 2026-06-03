const mysql = require("mysql2/promise");
require("dotenv").config();

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "smart_cafeteria",
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: true,
};

const pool = mysql.createPool(dbConfig);

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.query("SELECT 1 AS ok");
    connection.release();

    return {
      connected: true,
      host: dbConfig.host,
      database: dbConfig.database,
    };
  } catch (error) {
    return {
      connected: false,
      host: dbConfig.host,
      database: dbConfig.database,
      message: error.message,
    };
  }
}

module.exports = {
  pool,
  dbConfig,
  testConnection,
};
