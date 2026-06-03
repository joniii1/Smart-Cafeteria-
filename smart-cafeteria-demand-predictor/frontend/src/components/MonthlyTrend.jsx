import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function MonthlyTrend({ data = [] }) {
  const rows = data.map((row) => ({
    ...row,
    quantity: Number(row.quantity || 0),
    revenue: Number(row.revenue || 0),
  }));

  return (
    <section className="chart-card">
      <div className="section-title">
        <div>
          <p className="eyebrow">Consumption</p>
          <h3>Monthly Demand Trend</h3>
        </div>
      </div>

      {rows.length ? (
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="tealFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f9f9a" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="#0f9f9a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#d9e2ec" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#52677a", fontSize: 12 }} />
              <YAxis tick={{ fill: "#52677a", fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#d9e2ec" }} />
              <Area
                dataKey="quantity"
                name="Units sold"
                stroke="#0f9f9a"
                strokeWidth={3}
                fill="url(#tealFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="empty-state">Monthly consumption appears after seed data is loaded.</div>
      )}
    </section>
  );
}
