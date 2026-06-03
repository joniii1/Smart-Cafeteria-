import { Banknote, CalendarCheck, ReceiptText, TrendingUp } from "lucide-react";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value || 0));
}

export default function SummaryCards({ summary }) {
  const cards = [
    {
      label: "Today Sales",
      value: Number(summary?.today_sales || 0).toLocaleString(),
      detail: `${Number(summary?.transactions || 0).toLocaleString()} transactions`,
      icon: ReceiptText,
    },
    {
      label: "Today Revenue",
      value: formatCurrency(summary?.total_revenue),
      detail: "POS revenue captured in MySQL",
      icon: Banknote,
    },
    {
      label: "Tomorrow Forecasts",
      value: Number(summary?.tomorrow_predictions?.length || 0).toLocaleString(),
      detail: "Active menu products predicted",
      icon: CalendarCheck,
    },
    {
      label: "Waste Control",
      value: "Active",
      detail: "Preparation plan is demand-aware",
      icon: TrendingUp,
    },
  ];

  return (
    <div className="summary-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article className="summary-card" key={card.label}>
            <div className="summary-icon">
              <Icon size={21} />
            </div>
            <div>
              <span>{card.label}</span>
              <strong>{card.value}</strong>
              <p>{card.detail}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
