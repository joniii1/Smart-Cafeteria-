import { CloudSun, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  aggregateDemand,
  fetchWeather,
  generatePredictions,
  getDashboardSummary,
  getPredictions,
} from "../api.js";
import AdvancedInsights from "./AdvancedInsights.jsx";
import MonthlyTrend from "./MonthlyTrend.jsx";
import PredictionCard from "./PredictionCard.jsx";
import RecommendationPanel from "./RecommendationPanel.jsx";
import SalesChart from "./SalesChart.jsx";
import SummaryCards from "./SummaryCards.jsx";
import TopProducts from "./TopProducts.jsx";
import WeatherCard from "./WeatherCard.jsx";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [summaryPayload, predictionPayload] = await Promise.all([
        getDashboardSummary(),
        getPredictions(),
      ]);

      setSummary(summaryPayload);
      setPredictions(predictionPayload.data || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function runAction(action, label) {
    setBusyAction(label);
    setError("");

    try {
      await action();
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyAction("");
    }
  }

  const tomorrowPredictions = useMemo(() => {
    return summary?.tomorrow_predictions?.length ? summary.tomorrow_predictions : predictions;
  }, [summary, predictions]);

  if (loading) {
    return (
      <div className="loading-panel">
        <RefreshCw className="spin" size={22} />
        Loading cafeteria intelligence...
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <section className="command-panel">
        <div>
          <p className="eyebrow">Live demand operations</p>
          <h2>Forecast tomorrow, track today, reduce waste.</h2>
          <p>
            {summary?.waste_reduction_message ||
              "Predictions help staff prepare closer to real demand."}
          </p>
          <div className="presentation-metrics">
            <span>
              <strong>{Number(summary?.today_sales || 0).toLocaleString()}</strong>
              units today
            </span>
            <span>
              <strong>{Number(tomorrowPredictions.length || 0).toLocaleString()}</strong>
              forecasts ready
            </span>
            <span>
              <strong>{summary?.weather?.weather_condition || "Weather"}</strong>
              demand signal
            </span>
          </div>
        </div>
        <div className="command-actions">
          <button
            className="secondary-button"
            onClick={() => runAction(fetchWeather, "weather")}
            disabled={Boolean(busyAction)}
          >
            <CloudSun size={18} />
            {busyAction === "weather" ? "Updating..." : "Fetch weather"}
          </button>
          <button
            className="secondary-button"
            onClick={() => runAction(aggregateDemand, "aggregate")}
            disabled={Boolean(busyAction)}
          >
            <RefreshCw size={18} />
            {busyAction === "aggregate" ? "Aggregating..." : "Aggregate demand"}
          </button>
          <button
            className="primary-button"
            onClick={() => runAction(() => generatePredictions({ includeBacktest: true }), "predict")}
            disabled={Boolean(busyAction)}
          >
            <Wand2 size={18} />
            {busyAction === "predict" ? "Generating..." : "Generate predictions"}
          </button>
        </div>
      </section>

      {error && <div className="error-banner">{error}</div>}

      <SummaryCards summary={summary} />

      <AdvancedInsights summary={summary} />

      <div className="dashboard-grid two-column">
        <WeatherCard weather={summary?.weather} message={summary?.weather_message} />
        <RecommendationPanel predictions={tomorrowPredictions} />
      </div>

      <section className="section-block">
        <div className="section-title">
          <div>
            <p className="eyebrow">Tomorrow</p>
            <h3>Demand Preparation Plan</h3>
          </div>
          <span className="soft-badge">
            <Sparkles size={15} />
            {summary?.system_status?.target_prediction_date || "Next service day"}
          </span>
        </div>

        {tomorrowPredictions.length ? (
          <div className="prediction-grid">
            {tomorrowPredictions.map((prediction) => (
              <PredictionCard key={prediction.id || prediction.product_id} prediction={prediction} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            No predictions yet. Generate predictions after seeding and aggregating demand.
          </div>
        )}
      </section>

      <div className="dashboard-grid analytics-grid">
        <SalesChart data={summary?.prediction_vs_actual_by_day || []} />
        <MonthlyTrend data={summary?.monthly_trend || []} />
      </div>

      <div className="dashboard-grid analytics-grid">
        <TopProducts products={summary?.top_products || []} />
        <SalesChart
          title="Product Prediction Accuracy"
          compact
          data={summary?.prediction_vs_actual || []}
          xKey="product_name"
        />
      </div>
    </div>
  );
}
