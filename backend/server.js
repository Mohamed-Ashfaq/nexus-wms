require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const formatProduct = (row) => ({
  ...row,
  category: row.category || 'General',
  price: Number(row.price || 0),
  quantity: Number(row.quantity || 0),
});

const validateProduct = (body) => {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be valid JSON' };
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const sku = typeof body.sku === 'string' ? body.sku.trim() : '';
  const category = typeof body.category === 'string' && body.category.trim()
    ? body.category.trim()
    : 'General';
  const location = body.location == null || body.location === ''
    ? null
    : (typeof body.location === 'string' ? body.location.trim() : null);

  if (!name) return { error: 'Product name is required' };
  if (name.length > 100) return { error: 'Product name must be 100 characters or fewer' };
  if (!sku) return { error: 'SKU is required' };
  if (sku.length > 50) return { error: 'SKU must be 50 characters or fewer' };
  if (category.length > 50) return { error: 'Category must be 50 characters or fewer' };
  if (location && location.length > 50) return { error: 'Location must be 50 characters or fewer' };

  const quantity = body.quantity === undefined || body.quantity === '' ? 0 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: 'Quantity must be a non-negative whole number' };
  }

  const price = body.price === undefined || body.price === '' ? 0 : Number(body.price);
  if (!Number.isFinite(price) || price < 0) {
    return { error: 'Price must be a non-negative number' };
  }

  return {
    data: {
      name,
      sku,
      category,
      price: Math.round(price * 100) / 100,
      quantity,
      location,
    },
  };
};

const handleDbError = (err, res) => {
  if (err.code === '23505') {
    return res.status(409).json({ error: 'A product with that SKU already exists' });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input format' });
  }
  console.error('Database error:', err.message);
  return res.status(500).json({ error: 'Internal server error' });
};

/**
 * Idempotently ensures new columns and activity_logs exist on existing PVCs.
 */
async function ensureSchema(pool) {
  await pool.query(`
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
  `);
  await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'General';`);
  await pool.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2) DEFAULT 0;`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id SERIAL PRIMARY KEY,
      product_id INTEGER,
      product_name VARCHAR(100) NOT NULL,
      sku VARCHAR(50) NOT NULL,
      action VARCHAR(30) NOT NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
}

async function logActivity(pool, { productId, productName, sku, action, details }) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (product_id, product_name, sku, action, details) VALUES ($1,$2,$3,$4,$5)',
      [productId, productName, sku, action, details]
    );
  } catch (err) {
    console.error('Failed to record activity log:', err.message);
  }
}

function createApp(pool) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (err) {
      console.error('Health check failed:', err.message);
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.get('/api/products', async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM products ORDER BY id');
      res.json(result.rows.map(formatProduct));
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.get('/api/products/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product ID' });
    try {
      const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
      res.json(formatProduct(result.rows[0]));
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.post('/api/products', async (req, res) => {
    const { error, data } = validateProduct(req.body);
    if (error) return res.status(400).json({ error });
    try {
      const result = await pool.query(
        'INSERT INTO products (name, sku, category, price, quantity, location) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
        [data.name, data.sku, data.category, data.price, data.quantity, data.location]
      );
      const product = formatProduct(result.rows[0]);
      await logActivity(pool, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        action: 'CREATED',
        details: `Added ${product.quantity} units @ $${product.price.toFixed(2)} (${product.category})`,
      });
      res.status(201).json(product);
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.put('/api/products/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product ID' });
    const { error, data } = validateProduct(req.body);
    if (error) return res.status(400).json({ error });
    try {
      const result = await pool.query(
        'UPDATE products SET name=$1, sku=$2, category=$3, price=$4, quantity=$5, location=$6 WHERE id=$7 RETURNING *',
        [data.name, data.sku, data.category, data.price, data.quantity, data.location, id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
      const product = formatProduct(result.rows[0]);
      await logActivity(pool, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        action: 'UPDATED',
        details: `Updated qty=${product.quantity}, price=$${product.price.toFixed(2)}, loc=${product.location || '—'}`,
      });
      res.json(product);
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.patch('/api/products/:id/stock', async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product ID' });
    const delta = Number(req.body && req.body.delta);
    if (!Number.isInteger(delta) || delta === 0) {
      return res.status(400).json({ error: 'Stock delta must be a non-zero whole number' });
    }
    try {
      const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
      if (!existing.rows.length) return res.status(404).json({ error: 'Product not found' });

      const result = await pool.query(
        'UPDATE products SET quantity = quantity + $1 WHERE id = $2 AND quantity + $1 >= 0 RETURNING *',
        [delta, id]
      );
      if (!result.rows.length) {
        return res.status(400).json({ error: 'Stock cannot go below 0' });
      }
      const product = formatProduct(result.rows[0]);
      const sign = delta > 0 ? `+${delta}` : `${delta}`;
      await logActivity(pool, {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        action: 'STOCK_ADJUSTED',
        details: `Adjusted stock ${sign} (now ${product.quantity})`,
      });
      res.json(product);
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid product ID' });
    try {
      const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);
      if (!result.rowCount) return res.status(404).json({ error: 'Product not found' });
      const deleted = formatProduct(result.rows[0]);
      await logActivity(pool, {
        productId: deleted.id,
        productName: deleted.name,
        sku: deleted.sku,
        action: 'DELETED',
        details: `Removed product (${deleted.quantity} units)`,
      });
      res.json({ message: 'Deleted', id: deleted.id });
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.get('/api/activity', async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 50');
      res.json(result.rows);
    } catch (err) {
      handleDbError(err, res);
    }
  });

  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON in request body' });
    }
    console.error('Unhandled error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

if (require.main === module) {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'warehouse',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  pool.connect(async (err, client, release) => {
    if (err) return console.error('DB connection failed:', err.message);
    console.log('Database connected successfully');
    release();
    try {
      await ensureSchema(pool);
    } catch (schemaErr) {
      console.error('Schema check failed:', schemaErr.message);
    }
  });

  const PORT = process.env.PORT || 5000;
  const app = createApp(pool);
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
}

module.exports = { createApp, parseId, validateProduct, ensureSchema };
