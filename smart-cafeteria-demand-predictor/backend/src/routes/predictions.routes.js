const express = require("express");
const { generate, listPredictions } = require("../controllers/predictions.controller");
const { asyncHandler } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", asyncHandler(listPredictions));
router.post("/generate", asyncHandler(generate));

module.exports = router;
