import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  ShoppingCart,
  Sparkles,
  Utensils,
} from "lucide-react";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "pos", label: "POS Sales", icon: ShoppingCart },
  { id: "menu", label: "Menu", icon: ClipboardList },
];

export default function Sidebar({ activeView, onViewChange }) {
  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <div className="brand-mark">
          <Utensils size={22} />
        </div>
        <div>
          <strong>Smart Cafeteria</strong>
          <span>Demand Predictor</span>
        </div>
      </div>

      <nav className="nav-list">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${activeView === item.id ? "active" : ""}`}
              onClick={() => onViewChange(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="model-chip">
          <Sparkles size={16} />
          Explainable forecast model
        </div>
        <div className="metric-note">
          <BarChart3 size={16} />
          Historical sales, weather, events, and weekday trends.
        </div>
      </div>
    </aside>
  );
}
