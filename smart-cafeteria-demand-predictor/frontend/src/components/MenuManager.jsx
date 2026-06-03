import { CheckCircle2, Pencil, Plus, RefreshCw, Save, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createProduct, getAllProducts, updateProduct } from "../api.js";

const emptyForm = {
  name: "",
  category: "Main Course",
  price: "3.50",
  active: true,
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value || 0));
}

export default function MenuManager() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const categories = useMemo(() => {
    return [...new Set(products.map((product) => product.category))];
  }, [products]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const payload = await getAllProducts();
      setProducts(payload.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      active: Boolean(product.active),
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        ...form,
        price: Number(form.price),
        active: Boolean(form.active),
      };

      if (editingId) {
        await updateProduct(editingId, payload);
        setSuccess("Product updated.");
      } else {
        await createProduct(payload);
        setSuccess("Product created.");
      }

      resetForm();
      await loadProducts();
      window.setTimeout(() => setSuccess(""), 2400);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product) {
    setSaving(true);
    setError("");

    try {
      await updateProduct(product.id, {
        name: product.name,
        category: product.category,
        price: Number(product.price),
        active: !product.active,
      });
      await loadProducts();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spin" size={22} />
        Loading product menu...
      </div>
    );
  }

  return (
    <div className="menu-page">
      <section className="command-panel compact-panel">
        <div>
          <p className="eyebrow">Menu management</p>
          <h2>Maintain products used by POS and predictions.</h2>
          <p>Active products appear in the POS screen and prediction engine.</p>
        </div>
        <button className="secondary-button" onClick={loadProducts}>
          <RefreshCw size={18} />
          Refresh
        </button>
      </section>

      {success && <div className="success-banner">{success}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="menu-layout">
        <form className="panel-card product-form" onSubmit={handleSubmit}>
          <div className="section-title">
            <div>
              <p className="eyebrow">{editingId ? "Edit product" : "New product"}</p>
              <h3>{editingId ? "Update Menu Item" : "Add Menu Item"}</h3>
            </div>
            <Plus size={21} />
          </div>

          <label>
            Product name
            <input value={form.name} onChange={(event) => updateForm("name", event.target.value)} />
          </label>

          <label>
            Category
            <input
              list="category-options"
              value={form.category}
              onChange={(event) => updateForm("category", event.target.value)}
            />
            <datalist id="category-options">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </label>

          <label>
            Price
            <input
              type="number"
              min="0.1"
              step="0.05"
              value={form.price}
              onChange={(event) => updateForm("price", event.target.value)}
            />
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(event) => updateForm("active", event.target.checked)}
            />
            Active in POS
          </label>

          <div className="form-actions">
            <button className="primary-button" disabled={saving}>
              <Save size={18} />
              {saving ? "Saving..." : editingId ? "Save changes" : "Create product"}
            </button>
            {editingId && (
              <button type="button" className="secondary-button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="section-block product-list-section">
          <div className="section-title">
            <div>
              <p className="eyebrow">Database menu</p>
              <h3>Products</h3>
            </div>
          </div>

          {products.length ? (
            <div className="menu-product-list">
              {products.map((product) => (
                <article className="menu-product-row" key={product.id}>
                  <div>
                    <span className="category-label">{product.category}</span>
                    <h4>{product.name}</h4>
                    <p>{formatCurrency(product.price)}</p>
                  </div>
                  <div className="menu-row-actions">
                    <span className={`status-pill ${product.active ? "ok" : "danger"}`}>
                      {product.active ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      {product.active ? "Active" : "Inactive"}
                    </span>
                    <button className="icon-button" title="Edit product" onClick={() => startEdit(product)}>
                      <Pencil size={17} />
                    </button>
                    <button
                      className="secondary-button small-button"
                      onClick={() => toggleActive(product)}
                      disabled={saving}
                    >
                      {product.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No products found. Run the seed script or create a product.</div>
          )}
        </section>
      </div>
    </div>
  );
}
