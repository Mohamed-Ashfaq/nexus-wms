const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp, parseId, validateProduct } = require('../server');

function createMockPool() {
  const products = [
    { id: 1, name: 'Laptop', sku: 'SKU-001', category: 'Electronics', price: '999.99', quantity: 50, location: 'A1' },
  ];
  const logs = [];
  let nextId = 2;
  let nextLogId = 1;

  return {
    products,
    logs,
    async query(sql, params = []) {
      const normalized = sql.trim();
      if (normalized === 'SELECT 1') {
        return { rows: [{ '?column?': 1 }], rowCount: 1 };
      }
      if (normalized.startsWith('SELECT * FROM products ORDER BY id')) {
        return { rows: [...products], rowCount: products.length };
      }
      if (normalized.startsWith('SELECT * FROM products WHERE id = $1')) {
        const found = products.filter((p) => p.id === params[0]);
        return { rows: found, rowCount: found.length };
      }
      if (normalized.startsWith('INSERT INTO products')) {
        const [name, sku, category, price, quantity, location] = params;
        if (products.some((p) => p.sku === sku)) {
          const err = new Error('duplicate key');
          err.code = '23505';
          throw err;
        }
        const row = { id: nextId++, name, sku, category, price: String(price), quantity, location };
        products.push(row);
        return { rows: [row], rowCount: 1 };
      }
      if (normalized.startsWith('UPDATE products SET quantity = quantity + $1')) {
        const [delta, id] = params;
        const item = products.find((p) => p.id === id);
        if (!item || item.quantity + delta < 0) return { rows: [], rowCount: 0 };
        item.quantity += delta;
        return { rows: [item], rowCount: 1 };
      }
      if (normalized.startsWith('DELETE FROM products WHERE id = $1')) {
        const idx = products.findIndex((p) => p.id === params[0]);
        if (idx === -1) return { rows: [], rowCount: 0 };
        const [removed] = products.splice(idx, 1);
        return { rows: [removed], rowCount: 1 };
      }
      if (normalized.startsWith('INSERT INTO activity_logs')) {
        const [product_id, product_name, sku, action, details] = params;
        logs.unshift({ id: nextLogId++, product_id, product_name, sku, action, details, created_at: new Date().toISOString() });
        return { rows: [], rowCount: 1 };
      }
      if (normalized.startsWith('SELECT * FROM activity_logs')) {
        return { rows: logs.slice(0, 50), rowCount: logs.length };
      }
      throw new Error(`Unhandled query in mock: ${normalized}`);
    },
  };
}

async function withServer(pool, fn) {
  const app = createApp(pool);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

describe('helpers', () => {
  it('parseId accepts positive integers and rejects invalid values', () => {
    assert.equal(parseId('42'), 42);
    assert.equal(parseId('0'), null);
    assert.equal(parseId('-5'), null);
    assert.equal(parseId('abc'), null);
  });

  it('validateProduct checks required fields, price, and quantity', () => {
    assert.match(validateProduct({}).error, /name is required/i);
    assert.match(validateProduct({ name: 'Mouse', sku: 'S1', quantity: -1 }).error, /non-negative whole number/i);
    assert.match(validateProduct({ name: 'Mouse', sku: 'S1', price: -5 }).error, /non-negative number/i);

    const ok = validateProduct({ name: ' Mouse ', sku: ' SKU-9 ', category: 'Peripherals', price: '29.995', quantity: '10' });
    assert.equal(ok.error, undefined);
    assert.deepEqual(ok.data, {
      name: 'Mouse',
      sku: 'SKU-9',
      category: 'Peripherals',
      price: 30,
      quantity: 10,
      location: null,
    });
  });
});

describe('API endpoints', () => {
  let pool;

  beforeEach(() => {
    pool = createMockPool();
  });

  it('GET /health returns 200 when database is reachable', async () => {
    await withServer(pool, async (base) => {
      const res = await fetch(`${base}/health`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.status, 'ok');
    });
  });

  it('POST /api/products creates a product, blocks duplicate SKU, and logs activity', async () => {
    await withServer(pool, async (base) => {
      const createRes = await fetch(`${base}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Mouse', sku: 'SKU-009', category: 'Peripherals', price: 25.5, quantity: 12, location: 'C1' }),
      });
      assert.equal(createRes.status, 201);
      const created = await createRes.json();
      assert.equal(created.price, 25.5);

      const dupRes = await fetch(`${base}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Mouse 2', sku: 'SKU-009', quantity: 1 }),
      });
      assert.equal(dupRes.status, 409);

      const actRes = await fetch(`${base}/api/activity`);
      const logs = await actRes.json();
      assert.equal(logs.length, 1);
      assert.equal(logs[0].action, 'CREATED');
    });
  });

  it('PATCH /api/products/:id/stock adjusts quantity and prevents negative stock', async () => {
    await withServer(pool, async (base) => {
      const incRes = await fetch(`${base}/api/products/1/stock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: 5 }),
      });
      assert.equal(incRes.status, 200);
      assert.equal((await incRes.json()).quantity, 55);

      const underRes = await fetch(`${base}/api/products/1/stock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: -999 }),
      });
      assert.equal(underRes.status, 400);
    });
  });

  it('DELETE /api/products/:id returns 404 when missing and logs when deleted', async () => {
    await withServer(pool, async (base) => {
      const missing = await fetch(`${base}/api/products/999`, { method: 'DELETE' });
      assert.equal(missing.status, 404);

      const del = await fetch(`${base}/api/products/1`, { method: 'DELETE' });
      assert.equal(del.status, 200);

      const logs = await (await fetch(`${base}/api/activity`)).json();
      assert.equal(logs[0].action, 'DELETED');
    });
  });
});
