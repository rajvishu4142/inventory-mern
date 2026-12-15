import { useEffect, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const API_BASE_URL = 'https://inventory-mern-i29q.onrender.com/api';

const fetchList = async (endpoint) => {
  const response = await apiFetch(`${API_BASE_URL}/${endpoint}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || `Unable to load ${endpoint}.`);
  if (Array.isArray(data)) return data;

  const singularKeys = { products: 'product', sales: 'sale' };
  const records = data[endpoint] || data[singularKeys[endpoint]];
  if (!Array.isArray(records)) throw new Error(`Invalid ${endpoint} response.`);
  return records;
};

const dateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const formatCurrency = (value) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN');
};

const getToday = () => dateKey(new Date());
const getMonthStart = () => {
  const date = new Date();
  date.setDate(1);
  return dateKey(date);
};

function Report() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [startDate, setStartDate] = useState(getMonthStart);
  const [endDate, setEndDate] = useState(getToday);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadReportData = async () => {
      try {
        const [productRecords, saleRecords] = await Promise.all([
          fetchList('products'),
          fetchList('sales'),
        ]);
        if (isMounted) {
          setProducts(productRecords);
          setSales(saleRecords);
          setError('');
        }
      } catch (loadError) {
        console.error('Unable to load report data:', loadError);
        if (isMounted) setError(loadError.message || 'Unable to load report data.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadReportData();
    return () => {
      isMounted = false;
    };
  }, []);

  const invalidDateRange = Boolean(startDate && endDate && startDate > endDate);
  const reportSales = invalidDateRange
    ? []
    : sales.filter((sale) => {
      const saleDate = dateKey(sale.saleDate);
      return saleDate && saleDate >= startDate && saleDate <= endDate;
    });

  const activeProducts = products.filter((product) => product.status === 'active');
  const totalStockUnits = activeProducts.reduce(
    (total, product) => total + (Number(product.quantity) || 0),
    0
  );
  const stockCostValue = activeProducts.reduce(
    (total, product) =>
      total + (Number(product.quantity) || 0) * (Number(product.purchaseprice) || 0),
    0
  );
  const salesRevenue = reportSales.reduce(
    (total, sale) => total + (Number(sale.totalAmount) || 0),
    0
  );
  const unitsSold = reportSales.reduce(
    (total, sale) =>
      total + (sale.items || []).reduce((itemTotal, item) => itemTotal + (Number(item.quantity) || 0), 0),
    0
  );

  const salesByProduct = new Map();
  reportSales.forEach((sale) => {
    (sale.items || []).forEach((item) => {
      const productId = String(item.product?._id || item.product || item.product?.productname || 'unknown');
      const productName = item.product?.productname || 'Unknown product';
      const quantity = Number(item.quantity) || 0;
      const current = salesByProduct.get(productId) || {
        productId,
        productName,
        quantity: 0,
        revenue: 0,
      };
      current.quantity += quantity;
      current.revenue += Number(item.subtotal) || quantity * (Number(item.sellingPrice) || 0);
      salesByProduct.set(productId, current);
    });
  });
  const productSales = [...salesByProduct.values()].sort((first, second) => second.revenue - first.revenue);

  const inventoryRows = [...products].sort(
    (first, second) => (Number(first.quantity) || 0) - (Number(second.quantity) || 0)
  );

  return (
    <div>
      <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <main id="main">
        <div className="container-header">
          <div className="page-header">
            <div className="page-title">
              <h3><i className="fa-solid fa-chart-column" style={{ color: '#2563eb' }}></i>{' '}Reports</h3>
              <p>Review sales activity, product sales, and current inventory valuation.</p>
            </div>
          </div>

          <section className="card" aria-label="Report date range" style={{ marginBottom: '20px', padding: '18px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: '16px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="reportStartDate" className="form-label">From</label>
                <input
                  id="reportStartDate"
                  className="form-control"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label htmlFor="reportEndDate" className="form-label">To</label>
                <input
                  id="reportEndDate"
                  className="form-control"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
              <span style={{ color: '#64748b', fontSize: '14px' }}>
                Sales reports use the selected period. Inventory values show current active stock.
              </span>
            </div>
          </section>

          {invalidDateRange && (
            <div role="alert" className="alert alert-danger" style={{ marginBottom: '20px' }}>
              The start date must be on or before the end date.
            </div>
          )}
          {error && (
            <div role="alert" className="alert alert-danger" style={{ marginBottom: '20px' }}>
              {error}{' '}
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
            </div>
          )}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '16px',
            marginBottom: '20px',
          }}>
            <div className="card" style={{ padding: '18px' }}>
              <div style={{ color: '#64748b', marginBottom: '8px' }}>Sales Revenue</div>
              <strong style={{ color: '#0f766e', fontSize: '24px' }}>
                {isLoading ? '...' : formatCurrency(salesRevenue)}
              </strong>
              <div style={{ color: '#64748b', fontSize: '13px', marginTop: '6px' }}>Selected period</div>
            </div>
            <div className="card" style={{ padding: '18px' }}>
              <div style={{ color: '#64748b', marginBottom: '8px' }}>Sales Invoices</div>
              <strong style={{ color: '#1d4ed8', fontSize: '24px' }}>
                {isLoading ? '...' : reportSales.length.toLocaleString()}
              </strong>
              <div style={{ color: '#64748b', fontSize: '13px', marginTop: '6px' }}>Selected period</div>
            </div>
            <div className="card" style={{ padding: '18px' }}>
              <div style={{ color: '#64748b', marginBottom: '8px' }}>Units Sold</div>
              <strong style={{ color: '#7e22ce', fontSize: '24px' }}>
                {isLoading ? '...' : unitsSold.toLocaleString()}
              </strong>
              <div style={{ color: '#64748b', fontSize: '13px', marginTop: '6px' }}>Selected period</div>
            </div>
            <div className="card" style={{ padding: '18px' }}>
              <div style={{ color: '#64748b', marginBottom: '8px' }}>Current Stock Cost Value</div>
              <strong style={{ color: '#334155', fontSize: '24px' }}>
                {isLoading ? '...' : formatCurrency(stockCostValue)}
              </strong>
              <div style={{ color: '#64748b', fontSize: '13px', marginTop: '6px' }}>
                {isLoading ? '...' : `${totalStockUnits.toLocaleString()} active units`}
              </div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '20px' }}>
            <div style={{ padding: '18px 20px 8px' }}>
              <h4 style={{ margin: 0, color: '#1e293b' }}>Sales by Product</h4>
              <p style={{ color: '#64748b', margin: '6px 0 12px' }}>Units sold and revenue for the selected period.</p>
            </div>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Units Sold</th>
                    <th style={{ textAlign: 'right' }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="3" style={{ textAlign: 'center' }}>Loading sales report...</td></tr>
                  ) : productSales.length === 0 ? (
                    <tr><td colSpan="3" style={{ textAlign: 'center' }}>No product sales in this period.</td></tr>
                  ) : productSales.map((product) => (
                    <tr key={product.productId}>
                      <td>{product.productName}</td>
                      <td>{product.quantity.toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>{formatCurrency(product.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card" style={{ marginBottom: '20px' }}>
            <div style={{ padding: '18px 20px 8px' }}>
              <h4 style={{ margin: 0, color: '#1e293b' }}>Sales Register</h4>
              <p style={{ color: '#64748b', margin: '6px 0 12px' }}>Transactions recorded in the selected period.</p>
            </div>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Payment</th>
                    <th>Units</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>Loading sales...</td></tr>
                  ) : reportSales.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>No sales in this period.</td></tr>
                  ) : reportSales.map((sale) => {
                    const saleUnits = (sale.items || []).reduce(
                      (total, item) => total + (Number(item.quantity) || 0),
                      0
                    );
                    return (
                      <tr key={sale._id}>
                        <td>{sale.invoiceNumber || '—'}</td>
                        <td>{formatDate(sale.saleDate)}</td>
                        <td>{sale.customer?.customerName || '—'}</td>
                        <td>{sale.paymentMethod || '—'}</td>
                        <td>{saleUnits.toLocaleString()}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(Number(sale.totalAmount) || 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <div style={{ padding: '18px 20px 8px' }}>
              <h4 style={{ margin: 0, color: '#1e293b' }}>Inventory Valuation</h4>
              <p style={{ color: '#64748b', margin: '6px 0 12px' }}>Current stock and purchase-cost value by product.</p>
            </div>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Stock</th>
                    <th>Minimum Stock</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Stock Cost Value</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>Loading inventory report...</td></tr>
                  ) : inventoryRows.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center' }}>No products found.</td></tr>
                  ) : inventoryRows.map((product) => {
                    const quantity = Number(product.quantity) || 0;
                    const minStock = Number(product.minstock) || 0;
                    const isLowStock = product.status === 'active' && quantity <= minStock;
                    const value = quantity * (Number(product.purchaseprice) || 0);
                    return (
                      <tr key={product._id}>
                        <td>{product.productname}</td>
                        <td>{product.sku || '—'}</td>
                        <td>{quantity.toLocaleString()} {product.unit || 'pcs'}</td>
                        <td>{minStock.toLocaleString()}</td>
                        <td>{product.status !== 'active' ? 'Inactive' : isLowStock ? 'Low stock' : 'In stock'}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(value)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
      <Footer isSidebarOpen={isSidebarOpen} />
    </div>
  );
}

export default Report;
