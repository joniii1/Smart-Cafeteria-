function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function validateSale(req, _res, next) {
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity);

  if (!Number.isInteger(productId) || productId <= 0) {
    const error = new Error("product_id must be a positive integer.");
    error.status = 400;
    return next(error);
  }

  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 100) {
    const error = new Error("quantity must be a positive integer between 1 and 100.");
    error.status = 400;
    return next(error);
  }

  req.body.product_id = productId;
  req.body.quantity = quantity;
  return next();
}

function validateProduct(req, _res, next) {
  const price = Number(req.body.price);

  if (!req.body.name || String(req.body.name).trim().length < 2) {
    const error = new Error("Product name must contain at least 2 characters.");
    error.status = 400;
    return next(error);
  }

  if (!req.body.category || String(req.body.category).trim().length < 2) {
    const error = new Error("Product category must contain at least 2 characters.");
    error.status = 400;
    return next(error);
  }

  if (!Number.isFinite(price) || price <= 0) {
    const error = new Error("Product price must be a positive number.");
    error.status = 400;
    return next(error);
  }

  req.body.name = String(req.body.name).trim();
  req.body.category = String(req.body.category).trim();
  req.body.price = Number(price.toFixed(2));
  req.body.active = req.body.active === undefined ? true : Boolean(req.body.active);
  return next();
}

module.exports = {
  asyncHandler,
  validateSale,
  validateProduct,
};
