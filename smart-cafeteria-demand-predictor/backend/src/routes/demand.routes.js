const express = require("express");
const { aggregate, listDailyDemand } = require("../controllers/demand.controller");
const { asyncHandler } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/daily", asyncHandler(listDailyDemand));
router.post("/aggregate", asyncHandler(aggregate));

module.exports = router;
