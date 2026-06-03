const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || `Request failed with status ${response.status}`);
  }

  return payload;
}

export function getHealth() {
  return request("/health");
}

export function getMenu() {
  return request("/menu");
}

export function getAllProducts() {
  return request("/menu/all");
}

export function createProduct(product) {
  return request("/menu", {
    method: "POST",
    body: JSON.stringify(product),
  });
}

export function updateProduct(id, product) {
  return request(`/menu/${id}`, {
    method: "PUT",
    body: JSON.stringify(product),
  });
}

export function createSale(payload) {
  return request("/sale", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getRecentSales(limit = 20) {
  return request(`/sales?limit=${limit}`);
}

export function getWeatherToday() {
  return request("/weather/today");
}

export function fetchWeather() {
  return request("/weather/fetch", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function aggregateDemand() {
  return request("/demand/aggregate", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function getPredictions() {
  return request("/predictions");
}

export function generatePredictions(payload = { includeBacktest: true }) {
  return request("/predictions/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getDashboardSummary() {
  return request("/dashboard/summary");
}
