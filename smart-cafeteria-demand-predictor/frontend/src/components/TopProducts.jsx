import { Trophy } from "lucide-react";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function TopProducts({ products = [] }) {
  const maxQuantity = Math.max(...products.map((product) => Number(product.total_quantity || 0)), 1);

  return (
    <section className="chart-card">
      <div className="section-title">
        <div>
          <p className="eyebrow">Last 30 days</p>
          <h3>Top Products</h3>
        </div>
        <Trophy size={21} />
      </div>

      {products.length ? (
        <div className="top-product-list">
          {products.map((product) => {
            const quantity = Number(product.total_quantity || 0);
            const width = `${Math.max(8, (quantity / maxQuantity) * 100)}%`;

            return (
              <div className="top-product-row" key={product.id}>
                <div className="top-product-copy">
                  <strong>{product.name}</strong>
                  <span>
                    {quantity.toLocaleString()} sold - {formatCurrency(product.revenue)}
                  </span>
                </div>
                <div className="bar-track" aria-hidden="true">
                  <span style={{ width }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">Top products appear after POS or seed sales are stored.</div>
      )}
    </section>
  );
}
