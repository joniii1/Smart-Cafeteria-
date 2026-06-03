import { BadgeCheck, ChefHat, CircleAlert } from "lucide-react";

function confidenceClass(confidence) {
  if (confidence >= 85) return "high";
  if (confidence >= 72) return "medium";
  return "low";
}

export default function PredictionCard({ prediction }) {
  const confidence = Number(prediction.confidence || 0);
  const ConfidenceIcon = confidence >= 72 ? BadgeCheck : CircleAlert;

  return (
    <article className="prediction-card">
      <div className="prediction-top">
        <div>
          <span className="category-label">{prediction.category}</span>
          <h4>{prediction.product_name}</h4>
        </div>
        <ChefHat size={23} />
      </div>
      <div className="prediction-main">
        <strong>{Number(prediction.predicted_quantity || 0).toLocaleString()}</strong>
        <span>units expected</span>
      </div>
      <p>{prediction.recommendation_text}</p>
      <div className={`confidence-badge ${confidenceClass(confidence)}`}>
        <ConfidenceIcon size={16} />
        {confidence.toFixed(1)}% confidence
      </div>
    </article>
  );
}
