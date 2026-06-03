const express = require("express");
const {
  createProduct,
  getAllProducts,
  getMenu,
  updateProduct,
} = require("../controllers/menu.controller");
const { asyncHandler, validateProduct } = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", asyncHandler(getMenu));
router.get("/all", asyncHandler(getAllProducts));
router.post("/", validateProduct, asyncHandler(createProduct));
router.put("/:id", validateProduct, asyncHandler(updateProduct));

module.exports = router;
