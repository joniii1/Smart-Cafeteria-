# Smart Cafeteria Demand Predictor

![Node.js](https://img.shields.io/badge/Node.js-20%2B-0f9f9a)
![Express](https://img.shields.io/badge/Backend-Express-102a43)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-0f9f9a)
![Database](https://img.shields.io/badge/Database-MySQL-f59e0b)

Smart Cafeteria Demand Predictor is a full-stack SaaS-style prototype for cafeteria teams that need to predict daily meal demand, reduce food waste, avoid shortages, and make faster kitchen planning decisions.

The application combines MySQL sales history, menu products, weather, weekday patterns, special events, and recent demand trends. A React dashboard turns that data into operational recommendations that non-technical cafeteria staff can use before service.

## Why This Project Is Useful

Cafeterias often prepare food using habit, memory, or manual spreadsheets. That creates two expensive problems: overproduction that becomes waste, and underproduction that creates shortages. This project shows how a real software product can connect POS sales, weather, historical demand, and explainable forecasting to help staff prepare closer to actual demand.

## Technology Stack

- Backend: Node.js, Express.js, async/await, REST API
- Database: MySQL with `mysql2` connection pooling
- Frontend: React + Vite
- Charts: Recharts
- Icons: Lucide React
- Styling: custom modern CSS with navy, teal, white, and orange accents
- Weather: OpenWeatherMap API with mock fallback when no key is configured
- Prediction engine: JavaScript explainable statistical model

Node was chosen because it is installed locally and supports both the API server and prediction engine without making the demo depend on Python packages. MySQL is used as required so the project works cleanly with MySQL Workbench.

## Architecture Overview

```text
smart-cafeteria-demand-predictor/
  backend/
    server.js
    src/
      config/db.js
      models/schema.sql
      routes/
      controllers/
      services/
      middleware/
      scripts/
  frontend/
    src/
      api.js
      App.jsx
      styles.css
      components/
```

Backend flow:

```text
Route -> Controller -> Service -> MySQL
```

Frontend flow:

```text
React View -> centralized api.js -> Express REST API -> MySQL
```

## Database Schema

Database name: `smart_cafeteria`

Credentials expected for the demo:

- User: `root`
- Password: `root`
- Host: `localhost`
- Port: `3306`

Tables:

- `products`: menu products, categories, prices, active status
- `sales`: POS transactions stored with unit price, total price, date/time, and source
- `weather_logs`: daily weather records from OpenWeatherMap or mock fallback
- `daily_demand`: aggregated daily product demand with weather and event context
- `predictions`: saved demand forecasts and recommendation text

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Backend and database status |
| GET | `/api/menu` | Active menu products |
| GET | `/api/menu/all` | All products for menu management |
| POST | `/api/menu` | Create product |
| PUT | `/api/menu/:id` | Update product |
| POST | `/api/sale` | Save a POS sale |
| GET | `/api/sales` | Recent sales |
| GET | `/api/weather/today` | Today's weather record |
| POST | `/api/weather/fetch` | Fetch or mock weather for today and tomorrow |
| GET | `/api/demand/daily` | Aggregated daily demand |
| POST | `/api/demand/aggregate` | Rebuild daily demand from sales |
| GET | `/api/predictions` | Tomorrow predictions |
| POST | `/api/predictions/generate` | Generate predictions and backtest rows |
| GET | `/api/dashboard/summary` | Dashboard summary payload |

## MySQL Workbench Setup

1. Open MySQL Workbench.
2. Create or use a local connection on `localhost:3306`.
3. Confirm the root account password is `root`.
4. The setup script creates the `smart_cafeteria` database and all tables.

If the `mysql` command is not available in PATH, that is fine. This project connects to MySQL through the Node.js `mysql2` driver.

## Backend Setup

```bash
cd smart-cafeteria-demand-predictor/backend
npm install
cp .env.example .env
npm run setup-db
npm run seed
npm run aggregate
npm run predict
npm run dev
```

On Windows PowerShell, if `npm` is blocked by execution policy, use:

```powershell
npm.cmd install
npm.cmd run setup-db
npm.cmd run seed
npm.cmd run aggregate
npm.cmd run predict
npm.cmd run dev
```

The backend runs on:

```text
http://localhost:5000
```

## Where To Add API Keys

Add API keys in this file:

```text
smart-cafeteria-demand-predictor/backend/.env
```

For OpenWeatherMap, paste your key after `WEATHER_API_KEY=`:

```text
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=smart_cafeteria
DB_PORT=3306
WEATHER_API_KEY=paste_your_openweathermap_key_here
WEATHER_CITY=Pristina
```

Do not put API keys in frontend files. Frontend code is visible in the browser, so secrets belong only in backend `.env` files. The project still works if `WEATHER_API_KEY` is blank because the backend stores realistic mock weather.

## Frontend Setup

```bash
cd smart-cafeteria-demand-predictor/frontend
npm install
npm run dev
```

On Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
```

The frontend runs on:

```text
http://localhost:5173
```

Optional frontend environment variable:

```text
VITE_API_URL=http://localhost:5000/api
```

## Weather API Setup

The project works without a weather key by storing realistic mock weather. To use OpenWeatherMap:

1. Go to [OpenWeatherMap](https://openweathermap.org/).
2. Create a free account.
3. Open the API keys page.
4. Copy your API key.
5. Put it in `backend/.env`:

```text
WEATHER_API_KEY=your_key_here
WEATHER_CITY=Pristina
```

Then run:

```bash
npm run dev
```

From the dashboard, click `Fetch weather`.

## Seed Data

The seed script creates:

- Products: Burger, Sandwich, Coffee, Salad, Pizza, Water, Coke
- At least 10,000 POS-style sales transactions
- 180 days of sales and weather data
- Morning coffee patterns
- Lunch demand for sandwiches, burgers, pizza, and salad
- Hot-weather demand lift for Water and Coke
- Rain demand adjustments
- Exam Week coffee lift
- Weekend reduction for school cafeteria demand
- Monday and Friday behavior differences
- Aggregated daily demand rows

Run:

```bash
cd backend
npm run seed
```

## Prediction Engine

The prediction service uses an explainable statistical model:

- Product historical average
- Same day-of-week average
- Weekend adjustment
- Weather condition adjustment
- Temperature adjustment
- Special event adjustment
- Recent 7-day trend
- Confidence score based on history size and volatility

Generated predictions include:

- Product
- Predicted quantity
- Confidence percentage
- Model name
- Kitchen recommendation text

Run:

```bash
cd backend
npm run predict
```

This generates tomorrow predictions plus recent backtest predictions so the dashboard can compare predicted demand vs actual sales.

## Testing API Endpoints

Health:

```bash
curl http://localhost:5000/api/health
```

Menu:

```bash
curl http://localhost:5000/api/menu
```

Create a sale:

```bash
curl -X POST http://localhost:5000/api/sale \
  -H "Content-Type: application/json" \
  -d "{\"product_id\":1,\"quantity\":2}"
```

Dashboard:

```bash
curl http://localhost:5000/api/dashboard/summary
```

Generate predictions:

```bash
curl -X POST http://localhost:5000/api/predictions/generate \
  -H "Content-Type: application/json" \
  -d "{\"includeBacktest\":true}"
```

## Using The POS Screen

1. Start backend and frontend.
2. Open `http://localhost:5173`.
3. Go to `POS Sales`.
4. Products are loaded from `GET /api/menu`.
5. Select a quantity.
6. Click `Record sale`.
7. The sale is sent to `POST /api/sale` and stored in MySQL.
8. Recent sales update after the transaction is saved.

## Using The Dashboard

The dashboard shows:

- Today's total sales
- Today's revenue
- Weather signal and weather impact message
- Tomorrow demand predictions
- Kitchen preparation recommendations
- Top products
- Monthly consumption trend
- Prediction vs actual demand
- System status and last updated time

Use the dashboard action buttons to:

- Fetch weather
- Aggregate demand
- Generate predictions

## Presentation Guide

Suggested explanation:

1. "This is a cafeteria intelligence platform, not just a CRUD app."
2. "Sales from the POS are stored in MySQL and aggregated into daily demand."
3. "Weather is integrated through OpenWeatherMap, with a safe fallback for demos."
4. "The prediction engine is explainable: it combines historical demand, weekday behavior, weather, events, and recent trends."
5. "The dashboard translates model output into kitchen recommendations such as how many sandwiches or coffees to prepare tomorrow."
6. "The goal is to reduce waste without creating shortages."

## Future Improvements

- Add staff authentication and role-based access
- Add inventory purchasing recommendations
- Add product-level waste logging
- Add CSV/PDF exports for kitchen managers
- Add a Python scikit-learn model comparison service
- Add automatic scheduled prediction generation
- Add real POS hardware integration
- Add multi-location cafeteria support

## Screenshots

Add screenshots here after running the demo:

- Dashboard overview
- POS sales screen
- Menu management screen
- Prediction vs actual chart
