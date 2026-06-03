import { Clock, Database, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { getHealth } from "../api.js";
import Sidebar from "./Sidebar.jsx";

export default function Layout({ activeView, onViewChange, children }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let mounted = true;

    getHealth()
      .then((payload) => {
        if (mounted) setHealth(payload);
      })
      .catch((error) => {
        if (mounted) setHealth({ status: "error", database: { connected: false }, message: error.message });
      });

    return () => {
      mounted = false;
    };
  }, []);

  const dbConnected = Boolean(health?.database?.connected);

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onViewChange={onViewChange} />
      <main className="main-surface">
        <header className="topbar">
          <div>
            <p className="eyebrow">Smart Cafeteria Demand Predictor</p>
            <h1>Kitchen Intelligence Console</h1>
          </div>
          <div className="topbar-status">
            <span className={`status-pill ${dbConnected ? "ok" : "danger"}`}>
              <Database size={16} />
              {dbConnected ? "Database online" : "Database offline"}
            </span>
            <span className="status-pill">
              <Clock size={16} />
              {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            <button className="icon-button" title="Refresh page" onClick={() => window.location.reload()}>
              <RefreshCw size={18} />
            </button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
