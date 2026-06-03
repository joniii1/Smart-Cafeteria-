import { RefreshCw, Receipt, ShoppingBag } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createSale, getMenu, getRecentSales } from "../api.js";
import ProductCard from "./ProductCard.jsx";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value || 0));
}

export default function POSView() {
  const [menu, setMenu] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const loadPos = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [menuPayload, salesPayload] = await Promise.all([getMenu(), getRecentSales(12)]);
      setMenu(menuPayload.data || []);
      setRecentSales(salesPayload.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPos();
  }, [loadPos]);

  const categories = useMemo(() => {
    return [...new Set(menu.map((product) => product.category))];
  }, [menu]);

  function quantityFor(productId) {
    return quantities[productId] || 1;
  }

  function setQuantity(productId, quantity) {
    setQuantities((current) => ({
      ...current,
      [productId]: Math.min(Math.max(Number(quantity) || 1, 1), 20),
    }));
  }

  async function handleSale(product) {
    const quantity = quantityFor(product.id);
    setSavingId(product.id);
    setError("");

    try {
      const payload = await createSale({ product_id: product.id, quantity });
      setToast(`${payload.data.product_name} sale saved - ${formatCurrency(payload.data.total_price)}`);
      setQuantity(product.id, 1);
      const salesPayload = await getRecentSales(12);
      setRecentSales(salesPayload.data || []);
      window.setTimeout(() => setToast(""), 2600);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spin" size={22} />
        Loading POS menu...
      </div>
    );
  }

  return (
    <div className="pos-page">
      <section className="command-panel compact-panel">
        <div>
          <p className="eyebrow">Point of sale</p>
          <h2>Record cafeteria sales directly into MySQL.</h2>
          <p>Products are loaded from the backend menu endpoint.</p>
        </div>
        <button className="secondary-button" onClick={loadPos}>
          <RefreshCw size={18} />
          Refresh
        </button>
      </section>

      {toast && <div className="success-banner">{toast}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="pos-layout">
        <section className="pos-menu">
          {categories.map((category) => (
            <div className="section-block" key={category}>
              <div className="section-title">
                <div>
                  <p className="eyebrow">Menu category</p>
                  <h3>{category}</h3>
                </div>
              </div>
              <div className="product-grid">
                {menu
                  .filter((product) => product.category === category)
                  .map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={quantityFor(product.id)}
                      onQuantityChange={(quantity) => setQuantity(product.id, quantity)}
                      onSale={() => handleSale(product)}
                      saving={savingId === product.id}
                    />
                  ))}
              </div>
            </div>
          ))}

          {!menu.length && <div className="empty-state">No active products found.</div>}
        </section>

        <aside className="panel-card recent-sales-card">
          <div className="section-title">
            <div>
              <p className="eyebrow">POS Stream</p>
              <h3>Recent Sales</h3>
            </div>
            <Receipt size={21} />
          </div>

          {recentSales.length ? (
            <div className="recent-sales-list">
              {recentSales.map((sale) => (
                <div className="recent-sale-row" key={sale.id}>
                  <div className="mini-icon">
                    <ShoppingBag size={16} />
                  </div>
                  <div>
                    <strong>{sale.product_name}</strong>
                    <span>
                      {sale.quantity} units - {formatCurrency(sale.total_price)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">Sales will appear after POS entries are recorded.</div>
          )}
        </aside>
      </div>
    </div>
  );
}
