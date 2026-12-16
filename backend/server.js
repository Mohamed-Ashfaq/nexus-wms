require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'warehouse',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Test DB connection on startup
pool.connect((err, client, release) => {
  if (err) return console.error('DB connection failed:', err.message);
  console.log('Database connected successfully');
  release();
});

const parseId = (raw) => {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const validateProduct = (body) => {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be valid JSON' };
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const sku = typeof body.sku === 'string' ? body.sku.trim() : '';
  const location = body.location == null || body.location === ''
    ? null
    : (typeof body.location === 'string' ? body.location.trim() : null);

  if (!name) return { error: 'Product name is required' };
  if (name.length > 100) return { error: 'Product name must be 100 characters or fewer' };
  if (!sku) return { error: 'SKU is required' };
  if (sku.length > 50) return { error: 'SKU must be 50 characters or fewer' };
  if (location && location.length > 50) return { error: 'Location must be 50 characters or fewer' };

  const quantity = body.quantity === undefined || body.quantity === '' ? 0 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: 'Quantity must be a non-negative whole number' };
  }

  return { data: { name, sku, quantity, location } };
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
    res.json(result.rows);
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
    res.json(result.rows[0]);
  } catch (err) {
    handleDbError(err, res);
  }
});

app.post('/api/products', async (req, res) => {
  const { error, data } = validateProduct(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const result = await pool.query(
      'INSERT INTO products (name, sku, quantity, location) VALUES ($1,$2,$3,$4) RETURNING *',
      [data.name, data.sku, data.quantity, data.location]
    );
    res.status(201).json(result.rows[0]);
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
      'UPDATE products SET name=$1, sku=$2, quantity=$3, location=$4 WHERE id=$5 RETURNING *',
      [data.name, data.sku, data.quantity, data.location, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(result.rows[0]);
  } catch (err) {
    handleDbError(err, res);
  }
});

app.delete('/api/products/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product ID' });
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Deleted', id: result.rows[0].id });
  } catch (err) {
    handleDbError(err, res);
  }
});

// Handle malformed JSON and unexpected errors
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  console.error('Unhandled error:', err.message);
  return res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
