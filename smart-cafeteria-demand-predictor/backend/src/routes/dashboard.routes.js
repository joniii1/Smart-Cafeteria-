const express = require("express");
const { summary } = require("../controllers/dashboard.controller");
const { asyncHandler } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/summary", asyncHandler(summary));

module.exports = router;
