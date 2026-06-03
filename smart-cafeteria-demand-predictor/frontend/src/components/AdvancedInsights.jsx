import { AlertTriangle, Boxes, BrainCircuit, Target } from "lucide-react";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function severityClass(severity) {
  if (severity === "high") return "danger";
  if (severity === "medium") return "medium";
  return "ok";
}

export default function AdvancedInsights({ summary }) {
  const quality = summary?.forecast_quality;
  const inventory = summary?.inventory_plan;
  const alerts = summary?.operational_alerts || [];
  const explainability = summary?.model_explainability;
  const inventoryItems = inventory?.items?.slice(0, 5) || [];

  return (
    <section className="advanced-grid">
      <article className="advanced-card forecast-quality-card">
        <div className="section-title">
          <div>
            <p className="eyebrow">Model control</p>
            <h3>Forecast Quality</h3>
          </div>
          <Target size={22} />
        </div>

        {quality ? (
          <>
            <div className="quality-score">
              <strong>{Number(quality.accuracy || 0).toFixed(1)}%</strong>
              <span>{quality.label} accuracy</span>
            </div>
            <div className="quality-metrics">
              <span>
                <strong>{quality.mean_absolute_error}</strong>
                avg error
              </span>
              <span>
                <strong>{quality.bias}</strong>
                bias units
              </span>
              <span>
                <strong>{quality.days_evaluated}</strong>
                days tested
              </span>
            </div>
          </>
        ) : (
          <div className="empty-state">Generate predictions to calculate backtest quality.</div>
        )}
      </article>

      <article className="advanced-card">
        <div className="section-title">
          <div>
            <p className="eyebrow">Decision support</p>
            <h3>Operational Alerts</h3>
          </div>
          <AlertTriangle size={22} />
        </div>

        {alerts.length ? (
          <div className="alert-list">
            {alerts.map((alert) => (
              <div className={`alert-row ${severityClass(alert.severity)}`} key={alert.title}>
                <strong>{alert.title}</strong>
                <span>{alert.message}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No urgent demand risks detected.</div>
        )}
      </article>

      <article className="advanced-card inventory-card">
        <div className="section-title">
          <div>
            <p className="eyebrow">Prep planning</p>
            <h3>Inventory Buffer Plan</h3>
          </div>
          <Boxes size={22} />
        </div>

        {inventory ? (
          <>
            <div className="inventory-summary">
              <span>
                <strong>{inventory.total_prep_units}</strong>
                prep units
              </span>
              <span>
                <strong>{inventory.total_buffer_units}</strong>
                buffer units
              </span>
              <span>
                <strong>{formatCurrency(inventory.estimated_revenue)}</strong>
                forecast value
              </span>
            </div>
            <div className="inventory-list">
              {inventoryItems.map((item) => (
                <div className="inventory-row" key={item.product_id}>
                  <div>
                    <strong>{item.product_name}</strong>
                    <span>{item.prep_window}</span>
                  </div>
                  <div>
                    <strong>{item.prep_quantity}</strong>
                    <span>{item.risk_level} risk</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">Generate tomorrow predictions to build an inventory plan.</div>
        )}
      </article>

      <article className="advanced-card model-card">
        <div className="section-title">
          <div>
            <p className="eyebrow">Explainable AI</p>
            <h3>Model Signals</h3>
          </div>
          <BrainCircuit size={22} />
        </div>
        {explainability ? (
          <>
            <p>{explainability.objective}</p>
            <div className="signal-list">
              {explainability.signals?.map((signal) => (
                <span key={signal}>{signal}</span>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">Model details appear after dashboard data loads.</div>
        )}
      </article>
    </section>
  );
}
