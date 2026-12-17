import React, { useEffect, useState } from 'react';

const API = '/api/products';
const ACTIVITY_API = '/api/activity';

const styles = {
  root: { margin: 0, padding: 0, fontFamily: "'Segoe UI', sans-serif", background: '#0a0a0a', minHeight: '100vh', color: '#fff' },
  sidebar: { width: 220, background: '#111', height: '100vh', position: 'fixed', top: 0, left: 0, display: 'flex', flexDirection: 'column', borderRight: '1px solid #222' },
  logo: { padding: '28px 24px 20px', borderBottom: '1px solid #222' },
  logoText: { fontSize: 22, fontWeight: 800, letterSpacing: 2, background: 'linear-gradient(90deg, #e63946, #f4a261, #2ec4b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  logoSub: { fontSize: 10, color: '#555', letterSpacing: 3, marginTop: 2 },
  navItem: (active) => ({ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', cursor: 'pointer', color: active ? '#fff' : '#555', background: active ? '#1a1a1a' : 'transparent', borderLeft: active ? '3px solid #e63946' : '3px solid transparent', fontSize: 14, fontWeight: active ? 600 : 400, transition: 'all 0.2s' }),
  navIcon: { fontSize: 18 },
  main: { marginLeft: 220, padding: '32px 36px', minHeight: '100vh' },
  topbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  pageTitle: { fontSize: 26, fontWeight: 700, color: '#fff' },
  pageSubtitle: { fontSize: 13, color: '#555', marginTop: 4 },
  badge: (color) => ({ background: color, color: '#fff', padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: 1, display: 'inline-block' }),
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 32 },
  statCard: () => ({ background: '#111', border: '1px solid #1e1e1e', borderRadius: 16, padding: '24px', position: 'relative', overflow: 'hidden' }),
  statAccent: (color) => ({ position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: color }),
  statValue: { fontSize: 28, fontWeight: 800, color: '#fff', marginBottom: 4 },
  statLabel: { fontSize: 12, color: '#555', letterSpacing: 1, textTransform: 'uppercase' },
  statIcon: { fontSize: 28, position: 'absolute', right: 20, top: 20, opacity: 0.15 },
  card: { background: '#111', border: '1px solid #1e1e1e', borderRadius: 16, padding: 24, marginBottom: 24 },
  cardTitle: { fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 20, letterSpacing: 1, textTransform: 'uppercase' },
  toolbar: { display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' },
  searchBox: { flex: 1, minWidth: 200, background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10, padding: '10px 16px', color: '#fff', fontSize: 14, outline: 'none' },
  select: { background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10, padding: '10px 16px', color: '#fff', fontSize: 14, outline: 'none', cursor: 'pointer' },
  btnPrimary: { background: 'linear-gradient(135deg, #e63946, #c1121f)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 },
  btnSecondary: { background: '#1a1a1a', color: '#aaa', border: '1px solid #2a2a2a', borderRadius: 10, padding: '10px 16px', fontSize: 14, cursor: 'pointer' },
  btnDanger: { background: 'transparent', color: '#e63946', border: '1px solid #e63946', borderRadius: 8, padding: '6px 12px', fontSize: 12, cursor: 'pointer', fontWeight: 600 },
  btnEdit: { background: 'transparent', color: '#2ec4b6', border: '1px solid #2ec4b6', borderRadius: 8, padding: '6px 12px', fontSize: 12, cursor: 'pointer', fontWeight: 600 },
  btnQty: { background: '#1a1a1a', color: '#fff', border: '1px solid #2e2e2e', borderRadius: 6, width: 26, height: 26, fontSize: 14, fontWeight: 700, cursor: 'pointer', lineHeight: '22px', textAlign: 'center', padding: 0 },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '12px 14px', fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase', borderBottom: '1px solid #1e1e1e' },
  td: { padding: '14px 14px', fontSize: 14, color: '#ccc', borderBottom: '1px solid #161616' },
  trHover: { background: '#141414' },
  modal: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modalBox: { background: '#111', border: '1px solid #2a2a2a', borderRadius: 20, padding: 36, width: 500, maxWidth: '90vw' },
  modalTitle: { fontSize: 20, fontWeight: 700, marginBottom: 24, color: '#fff' },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: 12, color: '#555', letterSpacing: 1, textTransform: 'uppercase' },
  input: { background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 10, padding: '12px 16px', color: '#fff', fontSize: 14, outline: 'none' },
  formActions: { display: 'flex', gap: 12, justifyContent: 'flex-end' },
  emptyState: { textAlign: 'center', padding: '60px 20px', color: '#333' },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  errorBanner: { background: 'rgba(230,57,70,0.12)', border: '1px solid #e63946', color: '#ff8a92', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  dismissBtn: { background: 'transparent', border: 'none', color: '#ff8a92', cursor: 'pointer', fontSize: 16, fontWeight: 700, padding: '0 4px' },
  toast: { position: 'fixed', bottom: 24, right: 24, background: '#181818', border: '1px solid #2ec4b6', color: '#fff', padding: '12px 20px', borderRadius: 12, fontSize: 14, fontWeight: 600, zIndex: 1100, boxShadow: '0 10px 30px rgba(0,0,0,0.6)' },
};

const stockStatus = (qty) => {
  if (qty === 0) return { label: 'Out of Stock', color: '#e63946' };
  if (qty < 20) return { label: 'Low Stock', color: '#f4a261' };
  return { label: 'In Stock', color: '#2ec4b6' };
};

const actionColors = {
  CREATED: '#2ec4b6',
  UPDATED: '#457b9d',
  STOCK_ADJUSTED: '#f4a261',
  DELETED: '#e63946',
};

const formatCurrency = (val) => `$${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function App() {
  const [products, setProducts] = useState([]);
  const [activity, setActivity] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', sku: '', category: 'General', price: '', quantity: '', location: '' });
  const [editId, setEditId] = useState(null);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [hoveredRow, setHoveredRow] = useState(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3000);
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(API);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to load products (${res.status})`);
      if (!Array.isArray(data)) throw new Error('Unexpected response format from server');
      setProducts(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not reach the backend server');
    }
  };

  const fetchActivity = async () => {
    try {
      const res = await fetch(ACTIVITY_API);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setActivity(data);
    } catch {
      // Activity log is non-critical; keep UI responsive
    }
  };

  const refreshAll = async () => {
    await Promise.all([fetchProducts(), fetchActivity()]);
  };

  useEffect(() => { refreshAll(); }, []);

  const openModal = (product = null) => {
    setFormError('');
    if (product) {
      setForm({
        name: product.name,
        sku: product.sku,
        category: product.category || 'General',
        price: product.price ?? 0,
        quantity: product.quantity,
        location: product.location || '',
      });
      setEditId(product.id);
    } else {
      setForm({ name: '', sku: '', category: 'General', price: '', quantity: '', location: '' });
      setEditId(null);
    }
    setModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const qty = Number(form.quantity);
    const price = form.price === '' ? 0 : Number(form.price);
    if (!Number.isInteger(qty) || qty < 0) {
      setFormError('Quantity must be a whole number of 0 or more.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Price must be 0 or more.');
      return;
    }

    setSubmitting(true);
    try {
      const method = editId ? 'PUT' : 'POST';
      const url = editId ? `${API}/${editId}` : API;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          sku: form.sku.trim(),
          category: form.category.trim() || 'General',
          price,
          quantity: qty,
          location: form.location.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setModal(false);
      await refreshAll();
      showToast(editId ? 'Product updated' : 'Product added');
    } catch (err) {
      setFormError(err.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockAdjust = async (product, delta) => {
    try {
      const res = await fetch(`${API}/${product.id}/stock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to adjust stock');
      await refreshAll();
      showToast(`${product.name}: ${delta > 0 ? '+1' : '-1'} unit`);
    } catch (err) {
      setError(err.message || 'Failed to adjust stock');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Failed to delete product (${res.status})`);
      await refreshAll();
      showToast('Product deleted');
    } catch (err) {
      setError(err.message || 'Failed to delete product');
    }
  };

  const categories = ['all', ...Array.from(new Set(products.map((p) => p.category || 'General')))];

  const filtered = products.filter((p) => {
    const query = search.toLowerCase();
    const matchSearch =
      (p.name || '').toLowerCase().includes(query) ||
      (p.sku || '').toLowerCase().includes(query) ||
      (p.category || '').toLowerCase().includes(query);
    const status = stockStatus(p.quantity).label;
    const matchStatus = filterStatus === 'all' || status === filterStatus;
    const matchCategory = filterCategory === 'all' || (p.category || 'General') === filterCategory;
    return matchSearch && matchStatus && matchCategory;
  });

  const exportCsv = () => {
    const headers = ['ID', 'Name', 'SKU', 'Category', 'Price', 'Quantity', 'Location', 'Status'];
    const rows = filtered.map((p) => [
      p.id,
      `"${(p.name || '').replace(/"/g, '""')}"`,
      p.sku,
      `"${(p.category || 'General').replace(/"/g, '""')}"`,
      Number(p.price || 0).toFixed(2),
      p.quantity,
      `"${(p.location || '').replace(/"/g, '""')}"`,
      stockStatus(p.quantity).label,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-wms-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported CSV');
  };

  const totalProducts = products.length;
  const totalStock = products.reduce((s, p) => s + Number(p.quantity || 0), 0);
  const totalValue = products.reduce((s, p) => s + Number(p.quantity || 0) * Number(p.price || 0), 0);
  const lowStock = products.filter((p) => p.quantity > 0 && p.quantity < 20).length;
  const outOfStock = products.filter((p) => p.quantity === 0).length;

  const navItems = [
    { id: 'dashboard', icon: '▦', label: 'Dashboard' },
    { id: 'inventory', icon: '◫', label: 'Inventory' },
    { id: 'activity', icon: '◷', label: 'Activity Log' },
  ];

  const pageTitles = {
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    activity: 'Activity Log',
  };

  return (
    <div style={styles.root}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.logo}>
          <div style={styles.logoText}>NEXUS WMS</div>
          <div style={styles.logoSub}>WAREHOUSE MANAGEMENT</div>
        </div>
        <div style={{ marginTop: 16 }}>
          {navItems.map((n) => (
            <div key={n.id} style={styles.navItem(activeNav === n.id)} onClick={() => setActiveNav(n.id)}>
              <span style={styles.navIcon}>{n.icon}</span>
              {n.label}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 'auto', padding: '24px', borderTop: '1px solid #1a1a1a' }}>
          <div style={{ fontSize: 11, color: '#333', letterSpacing: 1 }}>NEXUS WMS v2.0</div>
          <div style={{ fontSize: 11, color: '#222', marginTop: 4 }}>© 2026</div>
        </div>
      </div>

      {/* Main */}
      <div style={styles.main}>
        <div style={styles.topbar}>
          <div>
            <div style={styles.pageTitle}>{pageTitles[activeNav]}</div>
            <div style={styles.pageSubtitle}>{new Date().toDateString()} — Real-time warehouse overview</div>
          </div>
          <button style={styles.btnPrimary} onClick={() => { setActiveNav('inventory'); openModal(); }}>
            + Add Product
          </button>
        </div>

        {error && (
          <div style={styles.errorBanner}>
            <span>⚠️ {error}</span>
            <button style={styles.dismissBtn} onClick={() => setError('')} aria-label="Dismiss error">×</button>
          </div>
        )}

        {/* Stats */}
        {activeNav !== 'activity' && (
          <div style={styles.statsGrid}>
            {[
              { label: 'Total Products', value: totalProducts, icon: '📦', color: '#e63946' },
              { label: 'Total Stock Units', value: totalStock, icon: '🏭', color: '#f4a261' },
              { label: 'Inventory Value', value: formatCurrency(totalValue), icon: '💰', color: '#2ec4b6' },
              { label: 'Low / Out of Stock', value: `${lowStock} / ${outOfStock}`, icon: '⚠️', color: '#e63946' },
            ].map((s, i) => (
              <div key={i} style={styles.statCard()}>
                <div style={styles.statAccent(s.color)} />
                <div style={styles.statIcon}>{s.icon}</div>
                <div style={styles.statValue}>{s.value}</div>
                <div style={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Dashboard Overview */}
        {activeNav === 'dashboard' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
            <div style={styles.card}>
              <div style={styles.cardTitle}>Stock Status Breakdown</div>
              {[
                { label: 'In Stock', color: '#2ec4b6', count: products.filter((p) => p.quantity >= 20).length },
                { label: 'Low Stock', color: '#f4a261', count: lowStock },
                { label: 'Out of Stock', color: '#e63946', count: outOfStock },
              ].map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: s.color }} />
                    <span style={{ fontSize: 14, color: '#aaa' }}>{s.label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 120, height: 6, background: '#1a1a1a', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${totalProducts ? (s.count / totalProducts) * 100 : 0}%`, height: '100%', background: s.color, borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 13, color: '#fff', fontWeight: 700, width: 20 }}>{s.count}</span>
                  </div>
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}>Recent Activity</div>
              {activity.slice(0, 4).map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>{a.product_name}</div>
                    <div style={{ fontSize: 12, color: '#666' }}>{a.details}</div>
                  </div>
                  <span style={styles.badge(actionColors[a.action] || '#555')}>{a.action}</span>
                </div>
              ))}
              {activity.length === 0 && <div style={{ color: '#444', fontSize: 13 }}>No activity recorded yet</div>}
            </div>
          </div>
        )}

        {/* Inventory Table */}
        {activeNav !== 'activity' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>Product Inventory</div>
            <div style={styles.toolbar}>
              <input
                style={styles.searchBox}
                placeholder="🔍  Search by name, SKU, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select style={styles.select} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                {categories.map((c) => (
                  <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>
                ))}
              </select>
              <select style={styles.select} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
              <button style={styles.btnSecondary} onClick={exportCsv}>Export CSV</button>
              {activeNav === 'inventory' && (
                <button style={styles.btnPrimary} onClick={() => openModal()}>+ Add Product</button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>📭</div>
                <div style={{ fontSize: 16, color: '#444' }}>No products found</div>
              </div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['ID', 'Product', 'Category', 'SKU', 'Price', 'Quantity', 'Location', 'Status', 'Actions'].map((h) => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => {
                    const status = stockStatus(p.quantity);
                    return (
                      <tr
                        key={p.id}
                        style={hoveredRow === p.id ? styles.trHover : {}}
                        onMouseEnter={() => setHoveredRow(p.id)}
                        onMouseLeave={() => setHoveredRow(null)}
                      >
                        <td style={{ ...styles.td, color: '#444', fontSize: 12 }}>#{p.id}</td>
                        <td style={{ ...styles.td, fontWeight: 600, color: '#fff' }}>{p.name}</td>
                        <td style={{ ...styles.td, color: '#888' }}>{p.category || 'General'}</td>
                        <td style={{ ...styles.td, fontFamily: 'monospace', color: '#f4a261' }}>{p.sku}</td>
                        <td style={{ ...styles.td, color: '#2ec4b6', fontWeight: 600 }}>{formatCurrency(p.price)}</td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <button
                              style={{ ...styles.btnQty, opacity: p.quantity === 0 ? 0.35 : 1 }}
                              disabled={p.quantity === 0}
                              onClick={() => handleStockAdjust(p, -1)}
                              title="Decrease stock by 1"
                            >
                              -
                            </button>
                            <span style={{ fontWeight: 700, minWidth: 26, textAlign: 'center', color: '#fff' }}>{p.quantity}</span>
                            <button
                              style={styles.btnQty}
                              onClick={() => handleStockAdjust(p, 1)}
                              title="Increase stock by 1"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td style={{ ...styles.td, color: '#888' }}>{p.location || '—'}</td>
                        <td style={styles.td}>
                          <span style={styles.badge(status.color)}>{status.label}</span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button style={styles.btnEdit} onClick={() => openModal(p)}>Edit</button>
                            <button style={styles.btnDanger} onClick={() => handleDelete(p.id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Full Activity Log View */}
        {activeNav === 'activity' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>Warehouse Activity Log</div>
            {activity.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>📜</div>
                <div style={{ fontSize: 16, color: '#444' }}>No activity logged yet</div>
              </div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Action', 'Product', 'SKU', 'Details', 'Time'].map((h) => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activity.map((a) => (
                    <tr key={a.id}>
                      <td style={styles.td}>
                        <span style={styles.badge(actionColors[a.action] || '#555')}>{a.action}</span>
                      </td>
                      <td style={{ ...styles.td, color: '#fff', fontWeight: 600 }}>{a.product_name}</td>
                      <td style={{ ...styles.td, fontFamily: 'monospace', color: '#f4a261' }}>{a.sku}</td>
                      <td style={styles.td}>{a.details}</td>
                      <td style={{ ...styles.td, color: '#666', fontSize: 12 }}>
                        {a.created_at ? new Date(a.created_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div style={styles.modal} onClick={(e) => e.target === e.currentTarget && setModal(false)}>
          <div style={styles.modalBox}>
            <div style={styles.modalTitle}>{editId ? '✏️ Edit Product' : '➕ Add New Product'}</div>
            {formError && (
              <div style={{ ...styles.errorBanner, marginBottom: 16 }}>
                <span>⚠️ {formError}</span>
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div style={styles.formGrid}>
                {[
                  { key: 'name', label: 'Product Name', placeholder: 'e.g. Laptop Pro', span: true, maxLength: 100 },
                  { key: 'sku', label: 'SKU', placeholder: 'e.g. SKU-001', maxLength: 50 },
                  { key: 'category', label: 'Category', placeholder: 'e.g. Electronics', maxLength: 50 },
                  { key: 'price', label: 'Price ($)', placeholder: '0.00', type: 'number', min: 0, step: '0.01' },
                  { key: 'quantity', label: 'Quantity', placeholder: '0', type: 'number', min: 0, step: 1 },
                  { key: 'location', label: 'Location', placeholder: 'e.g. A1', span: true, maxLength: 50 },
                ].map((f) => (
                  <div key={f.key} style={{ ...styles.formGroup, gridColumn: f.span ? 'span 2' : 'span 1' }}>
                    <label style={styles.label}>{f.label}</label>
                    <input
                      style={styles.input}
                      type={f.type || 'text'}
                      placeholder={f.placeholder}
                      min={f.min}
                      step={f.step}
                      maxLength={f.maxLength}
                      value={form[f.key]}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      required={f.key !== 'location' && f.key !== 'category' && f.key !== 'price'}
                    />
                  </div>
                ))}
              </div>
              <div style={styles.formActions}>
                <button type="button" style={styles.btnSecondary} onClick={() => setModal(false)} disabled={submitting}>Cancel</button>
                <button type="submit" style={{ ...styles.btnPrimary, opacity: submitting ? 0.6 : 1 }} disabled={submitting}>
                  {submitting ? 'Saving...' : (editId ? 'Update Product' : 'Add Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div style={styles.toast}>✓ {toast}</div>}
    </div>
  );
}
