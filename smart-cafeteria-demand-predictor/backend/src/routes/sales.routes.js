const express = require("express");
const { createSale, getRecentSales } = require("../controllers/sales.controller");
const { asyncHandler, validateSale } = require("../middleware/validateRequest");

const router = express.Router();

router.post("/sale", validateSale, asyncHandler(createSale));
router.get("/sales", asyncHandler(getRecentSales));

module.exports = router;
