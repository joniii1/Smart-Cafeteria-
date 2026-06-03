import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function normalizeRows(rows, xKey) {
  return rows.map((row) => ({
    ...row,
    [xKey]: row[xKey],
    predicted_quantity: Number(row.predicted_quantity || 0),
    actual_quantity: Number(row.actual_quantity || 0),
  }));
}

export default function SalesChart({
  data = [],
  title = "Predicted vs Actual Demand",
  compact = false,
  xKey = "date",
}) {
  const rows = normalizeRows(data, xKey);

  return (
    <section className="chart-card">
      <div className="section-title">
        <div>
          <p className="eyebrow">Demand Accuracy</p>
          <h3>{title}</h3>
        </div>
      </div>

      {rows.length ? (
        <div className={compact ? "chart-wrap compact" : "chart-wrap"}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#d9e2ec" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey={xKey} tick={{ fill: "#52677a", fontSize: 12 }} />
              <YAxis tick={{ fill: "#52677a", fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#d9e2ec" }} />
              <Legend />
              <Bar dataKey="actual_quantity" name="Actual" fill="#0f9f9a" radius={[5, 5, 0, 0]} />
              <Line
                dataKey="predicted_quantity"
                name="Predicted"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="empty-state">Prediction comparison appears after running `npm run predict`.</div>
      )}
    </section>
  );
}
