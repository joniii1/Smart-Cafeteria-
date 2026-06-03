const express = require("express");
const { fetchWeather, todayWeather } = require("../controllers/weather.controller");
const { asyncHandler } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/today", asyncHandler(todayWeather));
router.post("/fetch", asyncHandler(fetchWeather));

module.exports = router;
