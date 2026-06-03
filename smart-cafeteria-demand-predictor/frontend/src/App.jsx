import { useState } from "react";
import Layout from "./components/Layout.jsx";
import Dashboard from "./components/Dashboard.jsx";
import POSView from "./components/POSView.jsx";
import MenuManager from "./components/MenuManager.jsx";

export default function App() {
  const [activeView, setActiveView] = useState("dashboard");

  return (
    <Layout activeView={activeView} onViewChange={setActiveView}>
      {activeView === "dashboard" && <Dashboard />}
      {activeView === "pos" && <POSView />}
      {activeView === "menu" && <MenuManager />}
    </Layout>
  );
}
