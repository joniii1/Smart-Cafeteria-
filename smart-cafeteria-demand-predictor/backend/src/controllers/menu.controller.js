const { pool } = require("../config/db");

async function getMenu(_req, res) {
  const [rows] = await pool.query(
    `SELECT id, name, category, price, active, created_at
     FROM products
     WHERE active = TRUE
     ORDER BY category ASC, name ASC`
  );

  res.json({ data: rows });
}

async function getAllProducts(_req, res) {
  const [rows] = await pool.query(
    `SELECT id, name, category, price, active, created_at
     FROM products
     ORDER BY active DESC, category ASC, name ASC`
  );

  res.json({ data: rows });
}

async function createProduct(req, res) {
  const { name, category, price, active } = req.body;

  const [result] = await pool.query(
    `INSERT INTO products (name, category, price, active)
     VALUES (?, ?, ?, ?)`,
    [name, category, price, active]
  );

  const [rows] = await pool.query(
    "SELECT id, name, category, price, active, created_at FROM products WHERE id = ?",
    [result.insertId]
  );

  res.status(201).json({ data: rows[0], message: "Product created." });
}

async function updateProduct(req, res) {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    const error = new Error("Product id must be a positive integer.");
    error.status = 400;
    throw error;
  }

  const { name, category, price, active } = req.body;

  const [result] = await pool.query(
    `UPDATE products
     SET name = ?, category = ?, price = ?, active = ?
     WHERE id = ?`,
    [name, category, price, active, productId]
  );

  if (result.affectedRows === 0) {
    const error = new Error("Product not found.");
    error.status = 404;
    throw error;
  }

  const [rows] = await pool.query(
    "SELECT id, name, category, price, active, created_at FROM products WHERE id = ?",
    [productId]
  );

  res.json({ data: rows[0], message: "Product updated." });
}

module.exports = {
  getMenu,
  getAllProducts,
  createProduct,
  updateProduct,
};
