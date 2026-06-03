require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { testConnection } = require("./src/config/db");
const menuRoutes = require("./src/routes/menu.routes");
const salesRoutes = require("./src/routes/sales.routes");
const weatherRoutes = require("./src/routes/weather.routes");
const predictionsRoutes = require("./src/routes/predictions.routes");
const dashboardRoutes = require("./src/routes/dashboard.routes");
const demandRoutes = require("./src/routes/demand.routes");
const errorHandler = require("./src/middleware/errorHandler");

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "Smart Cafeteria Demand Predictor API",
    status: "online",
    docs: "/api/health",
  });
});

app.get("/api/health", async (_req, res) => {
  const db = await testConnection();

  res.json({
    status: "ok",
    service: "smart-cafeteria-demand-predictor",
    timestamp: new Date().toISOString(),
    database: db,
  });
});

app.use("/api/menu", menuRoutes);
app.use("/api", salesRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/demand", demandRoutes);
app.use("/api/predictions", predictionsRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use((req, _res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Smart Cafeteria API running on http://localhost:${PORT}`);
});
