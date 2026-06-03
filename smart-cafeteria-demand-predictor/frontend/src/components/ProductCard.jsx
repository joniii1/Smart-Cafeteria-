import { Minus, Plus, ShoppingCart } from "lucide-react";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value || 0));
}

export default function ProductCard({
  product,
  quantity,
  onQuantityChange,
  onSale,
  saving = false,
}) {
  return (
    <article className="product-card">
      <div className="product-card-top">
        <div>
          <span className="category-label">{product.category}</span>
          <h4>{product.name}</h4>
        </div>
        <strong>{formatCurrency(product.price)}</strong>
      </div>

      <div className="quantity-stepper">
        <button
          className="icon-button"
          title="Decrease quantity"
          onClick={() => onQuantityChange(quantity - 1)}
        >
          <Minus size={16} />
        </button>
        <input
          aria-label={`${product.name} quantity`}
          value={quantity}
          onChange={(event) => onQuantityChange(event.target.value)}
        />
        <button
          className="icon-button"
          title="Increase quantity"
          onClick={() => onQuantityChange(quantity + 1)}
        >
          <Plus size={16} />
        </button>
      </div>

      <button className="primary-button full-width" onClick={onSale} disabled={saving}>
        <ShoppingCart size={18} />
        {saving ? "Saving..." : "Record sale"}
      </button>
    </article>
  );
}
