CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  sku VARCHAR(50) UNIQUE NOT NULL,
  category VARCHAR(50) DEFAULT 'General',
  price NUMERIC(10, 2) DEFAULT 0,
  quantity INTEGER DEFAULT 0,
  location VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  product_id INTEGER,
  product_name VARCHAR(100) NOT NULL,
  sku VARCHAR(50) NOT NULL,
  action VARCHAR(30) NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO products (name, sku, category, price, quantity, location) VALUES
  ('Laptop', 'SKU-001', 'Electronics', 999.99, 50, 'A1'),
  ('Monitor', 'SKU-002', 'Electronics', 299.50, 30, 'A2'),
  ('Keyboard', 'SKU-003', 'Peripherals', 79.00, 100, 'B1')
ON CONFLICT (sku) DO NOTHING;
