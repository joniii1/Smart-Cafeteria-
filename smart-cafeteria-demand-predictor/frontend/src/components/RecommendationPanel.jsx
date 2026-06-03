import { ClipboardCheck, Utensils } from "lucide-react";

export default function RecommendationPanel({ predictions = [] }) {
  const sorted = [...predictions]
    .sort((a, b) => Number(b.predicted_quantity) - Number(a.predicted_quantity))
    .slice(0, 4);

  return (
    <section className="panel-card recommendation-panel">
      <div className="section-title">
        <div>
          <p className="eyebrow">Kitchen Notes</p>
          <h3>Preparation Priorities</h3>
        </div>
        <ClipboardCheck size={22} />
      </div>

      {sorted.length ? (
        <div className="recommendation-list">
          {sorted.map((prediction) => (
            <div className="recommendation-row" key={prediction.id || prediction.product_id}>
              <div className="mini-icon">
                <Utensils size={16} />
              </div>
              <div>
                <strong>{prediction.product_name}</strong>
                <span>{prediction.recommendation_text}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">Generate predictions to see kitchen recommendations.</div>
      )}
    </section>
  );
}
