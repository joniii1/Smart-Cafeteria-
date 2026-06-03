const { pool } = require("../config/db");
const { aggregateDate } = require("../services/demand.service");
const { toDateKey } = require("../services/date.service");

async function createSale(req, res) {
  const { product_id, quantity } = req.body;

  const [products] = await pool.query(
    `SELECT id, name, category, price
     FROM products
     WHERE id = ? AND active = TRUE
     LIMIT 1`,
    [product_id]
  );

  if (!products.length) {
    const error = new Error("Product not found or inactive.");
    error.status = 404;
    throw error;
  }

  const product = products[0];
  const unitPrice = Number(product.price);
  const totalPrice = Number((unitPrice * quantity).toFixed(2));

  const [result] = await pool.query(
    `INSERT INTO sales
      (product_id, quantity, unit_price, total_price, sold_at, source)
     VALUES (?, ?, ?, ?, NOW(), 'POS')`,
    [product.id, quantity, unitPrice, totalPrice]
  );

  await aggregateDate(toDateKey());

  res.status(201).json({
    data: {
      id: result.insertId,
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      quantity,
      unit_price: unitPrice,
      total_price: totalPrice,
      source: "POS",
    },
    message: "Sale recorded successfully.",
  });
}

async function getRecentSales(req, res) {
  const limit = Math.min(Number(req.query.limit || 50), 200);
  const [rows] = await pool.query(
    `SELECT
        s.id,
        s.product_id,
        p.name AS product_name,
        p.category,
        s.quantity,
        s.unit_price,
        s.total_price,
        s.sold_at,
        s.source
     FROM sales s
     JOIN products p ON p.id = s.product_id
     ORDER BY s.sold_at DESC, s.id DESC
     LIMIT ?`,
    [limit]
  );

  res.json({ data: rows });
}

module.exports = {
  createSale,
  getRecentSales,
};
