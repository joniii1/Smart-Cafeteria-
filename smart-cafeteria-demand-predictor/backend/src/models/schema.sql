CREATE DATABASE IF NOT EXISTS smart_cafeteria
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_cafeteria;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  sold_at DATETIME NOT NULL,
  source VARCHAR(40) NOT NULL DEFAULT 'POS',
  CONSTRAINT fk_sales_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  INDEX idx_sales_sold_at (sold_at),
  INDEX idx_sales_product_date (product_id, sold_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS weather_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  city VARCHAR(120) NOT NULL,
  temperature DECIMAL(5, 2) NOT NULL,
  humidity INT NOT NULL,
  weather_condition VARCHAR(80) NOT NULL,
  rain_probability DECIMAL(5, 2) NOT NULL,
  fetched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_weather_date_city (date, city),
  INDEX idx_weather_date (date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS daily_demand (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  product_id INT NOT NULL,
  total_quantity INT NOT NULL,
  total_revenue DECIMAL(10, 2) NOT NULL,
  day_of_week INT NOT NULL,
  is_weekend BOOLEAN NOT NULL,
  special_event VARCHAR(120),
  weather_condition VARCHAR(80),
  temperature DECIMAL(5, 2),
  CONSTRAINT fk_daily_demand_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  UNIQUE KEY uq_daily_product (date, product_id),
  INDEX idx_daily_date (date),
  INDEX idx_daily_product_date (product_id, date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS predictions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  product_id INT NOT NULL,
  predicted_quantity INT NOT NULL,
  confidence DECIMAL(5, 2) NOT NULL,
  model_name VARCHAR(120) NOT NULL,
  recommendation_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_predictions_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  UNIQUE KEY uq_prediction_date_product_model (date, product_id, model_name),
  INDEX idx_predictions_date (date),
  INDEX idx_predictions_product_date (product_id, date)
) ENGINE=InnoDB;
