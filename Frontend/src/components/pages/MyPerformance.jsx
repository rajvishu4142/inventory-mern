import { useEffect, useState } from 'react';
import '../styles/AdminAction.css';
import './MyPerformance.css';
import Header from '../includes/Header';
import Footer from '../includes/Footer';
import { apiFetch } from '../../apiFetch';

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

const getSaleCreator = (sale) =>
  (
    (typeof sale.createdBy === 'string' ? sale.createdBy : sale.createdBy?.name) ||
    sale.name ||
    'Unknown Staff'
  ).trim();

const formatCurrency = (value) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const BAR_COLORS = [
  'linear-gradient(90deg, #2dd4bf, #06b6d4)',
  'linear-gradient(90deg, #a855f7, #818cf8)',
  'linear-gradient(90deg, #f59e0b, #fbbf24)',
  'linear-gradient(90deg, #f97316, #fb923c)',
  'linear-gradient(90deg, #3b82f6, #60a5fa)',
];

function MyPerformance() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loggedInName = (sessionStorage.getItem('name') || 'Staff').trim();

  useEffect(() => {
    let isMounted = true;

    const loadPerformance = async () => {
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
        console.error('Unable to load inventory performance:', loadError);
        if (isMounted) setError(loadError.message || 'Unable to load performance data.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadPerformance();
    return () => {
      isMounted = false;
    };
  }, []);

  const now = new Date();
  const todayKey = dateKey(now);
  const monthKey = todayKey.slice(0, 7);

  // All sales for this month (used for Team Leaderboard rankings)
  const thisMonthsSales = sales.filter((sale) => dateKey(sale.saleDate).startsWith(monthKey));

  // Personal sales for this month (filtered by createdBy)
  const myMonthsSales = thisMonthsSales.filter(
    (sale) => getSaleCreator(sale).toLowerCase() === loggedInName.toLowerCase()
  );

  // Personal Today's Sales (filtered by createdBy)
  const todaysSales = myMonthsSales.filter((sale) => dateKey(sale.saleDate) === todayKey);

  const totalStock = products.reduce((sum, product) => sum + (Number(product.quantity) || 0), 0);
  const stockCostValue = products.reduce(
    (sum, product) => sum + (Number(product.quantity) || 0) * (Number(product.purchaseprice) || 0),
    0
  );
  const todaySalesTotal = todaysSales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0);
  const monthSalesTotal = myMonthsSales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0);
  const monthUnitsSold = myMonthsSales.reduce(
    (sum, sale) => sum + (sale.items || []).reduce((itemSum, item) => itemSum + (Number(item.quantity) || 0), 0),
    0
  );

  // 1. My Top Performing Products (Personal this month)
  const productSales = new Map();
  myMonthsSales.forEach((sale) => {
    (sale.items || []).forEach((item) => {
      const productId = String(item.product?._id || item.product || '');
      const productName =
        item.product?.productname ||
        products.find((product) => product._id === productId)?.productname ||
        'Unknown Product';
      const current = productSales.get(productId) || {
        productId,
        productName,
        quantity: 0,
        amount: 0,
      };
      current.quantity += Number(item.quantity) || 0;
      current.amount +=
        Number(item.subtotal) ||
        (Number(item.quantity) || 0) * (Number(item.sellingPrice || item.sellingprice) || 0);
      productSales.set(productId, current);
    });
  });

  const topProducts = [...productSales.values()]
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const maxUnits = topProducts[0]?.quantity || 1;

  // 2. Staff Performance & Leaderboard Logic (All staff this month)
  const staffPerformance = new Map();
  thisMonthsSales.forEach((sale) => {
    const staffName = getSaleCreator(sale);

    const current = staffPerformance.get(staffName) || {
      name: staffName,
      salesAmount: 0,
      invoicesDone: 0,
    };
    current.salesAmount += Number(sale.totalAmount) || 0;
    current.invoicesDone += 1;
    staffPerformance.set(staffName, current);
  });

  const staffRankings = [...staffPerformance.values()]
    .map((staff) => {
      let rating = 3.5;
      if (staff.invoicesDone >= 50) rating = 5.0;
      else if (staff.invoicesDone >= 30) rating = 4.9;
      else if (staff.invoicesDone >= 15) rating = 4.8;
      else if (staff.invoicesDone >= 5) rating = 4.7;
      else if (staff.invoicesDone >= 1) rating = 4.5;

      return { ...staff, rating: rating.toFixed(1) };
    })
    .sort((a, b) => b.salesAmount - a.salesAmount);

  const myRankIndex = staffRankings.findIndex(
    (s) => s.name.toLowerCase() === loggedInName.toLowerCase()
  );
  const myRankText = myRankIndex >= 0 ? `${myRankIndex + 1}` : '—';

  return (
    <div>
      <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <main id="main" style={{ marginLeft: isSidebarOpen ? '220px' : '0', transition: 'margin-left 0.3s ease' }}>
        <div className="page-wrapper">
          {/* Hero Banner */}
          <div className="page-hero">
            <div className="page-hero-left">
              <div className="page-avatar">{loggedInName.charAt(0).toUpperCase()}</div>
              <div>
                <h2 className="page-hero-title">My Performance</h2>
                <p className="page-hero-sub">
                  Great job today,<b> {loggedInName}</b>! Here's your impact.
                </p>
              </div>
            </div>
            <div className="page-rank-pill">
              <b>{myRankText}</b> Rank of this month 🏆
            </div>
          </div>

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

          {/* Top 5 Stat Cards */}
          <div className="page-stats-grid">
            <div className="page-stat-card page-card-cyan">
              <div>
                <div className="page-stat-label">Products in Inventory</div>
                <div className="page-stat-value">
                  {isLoading ? '...' : products.length.toLocaleString()}
                </div>
              </div>
              <i className="fa-solid fa-cube page-stat-icon" style={{ color: '#2dd4bf' }}></i>
            </div>

            <div className="page-stat-card page-card-indigo">
              <div>
                <div className="page-stat-label">Available Stock Units</div>
                <div className="page-stat-value">
                  {isLoading ? '...' : totalStock.toLocaleString()}
                </div>
              </div>
              <i className="fa-solid fa-arrow-trend-up page-stat-icon" style={{ color: '#818cf8' }}></i>
            </div>

            <div className="page-stat-card page-card-green">
              <div>
                <div className="page-stat-label">
                  Today's Sales <span className="page-badge-up">Live</span>
                </div>
                <div className="page-stat-value">
                  {isLoading ? '...' : formatCurrency(todaySalesTotal)}
                </div>
                {!isLoading && (
                  <div className="page-stat-detail">
                    {todaysSales.length} sale{todaysSales.length === 1 ? '' : 's'}
                  </div>
                )}
              </div>
            </div>

            <div className="page-stat-card page-card-purple">
              <div>
                <div className="page-stat-label">Sales This Month</div>
                <div className="page-stat-value">
                  {isLoading ? '...' : formatCurrency(monthSalesTotal)}
                </div>
                {!isLoading && (
                  <div className="page-stat-detail">
                    {monthUnitsSold.toLocaleString()} units sold
                  </div>
                )}
              </div>
              <i className="fa-solid fa-gauge-high page-stat-icon" style={{ color: '#c084fc' }}></i>
            </div>

            {/* Stock Cost Value Card */}
            <div className="page-stat-card page-card-cost">
              <div>
                <div className="page-stat-label">Stock Cost Value</div>
                <div className="page-stat-value">
                  {isLoading ? '...' : formatCurrency(stockCostValue)}
                </div>
              </div>
              <i className="fa-solid fa-sack-dollar page-stat-icon" style={{ color: '#64748b' }}></i>
            </div>
          </div>

          {/* Bottom 2 Panels */}
          <div className="page-bottom-grid">
            {/* My Top Performing Products */}
            <div className="page-panel">
              <div className="page-panel-header">
                <div>
                  <h4 className="page-panel-title">My Top Performing Products</h4>
                  <p className="page-panel-sub">Best-Selling This Month</p>
                </div>
              </div>
              <div className="table-responsive">
                <table className="page-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th style={{ textAlign: 'right' }}>Sales Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan="3" style={{ textAlign: 'center' }}>
                          Loading performance...
                        </td>
                      </tr>
                    ) : topProducts.length === 0 ? (
                      <tr>
                        <td colSpan="3" style={{ textAlign: 'center' }}>
                          No product sales recorded this month.
                        </td>
                      </tr>
                    ) : (
                      topProducts.map((product, idx) => {
                        const widthPercent = Math.max(
                          12,
                          Math.round((product.quantity / maxUnits) * 100)
                        );
                        return (
                          <tr key={product.productId}>
                            <td style={{ fontWeight: 600, color: 'var(--labelcolor)' }}>
                              {product.productName}
                            </td>
                            <td>
                              <div className="page-bar-wrap">
                                <span style={{ minWidth: '24px', fontWeight: 600 }}>
                                  {product.quantity}
                                </span>
                                <div className="page-bar-track">
                                  <div
                                    className="page-bar-fill"
                                    style={{
                                      width: `${widthPercent}%`,
                                      background: BAR_COLORS[idx % BAR_COLORS.length],
                                    }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              {formatCurrency(product.amount)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Team Leaderboard */}
            <div className="page-panel">
              <div className="page-panel-header">
                <div>
                  <h4 className="page-panel-title">Team Leaderboard</h4>
                  <p className="page-panel-sub">Staff Performance & Rankings</p>
                </div>
              </div>

              <div className="table-responsive">
                <table className="page-table">
                  <thead>
                    <tr>
                      <th>Staff Name</th>
                      <th># Invoices</th>
                      <th>Revenue Generated</th>
                      <th style={{ textAlign: 'right' }}>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center' }}>
                          Loading rankings...
                        </td>
                      </tr>
                    ) : staffRankings.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center' }}>
                          No staff sales recorded.
                        </td>
                      </tr>
                    ) : (
                      staffRankings.map((staff, index) => (
                        <tr key={staff.name} className={index === 0 ? 'page-row-top' : ''}>
                          <td>
                            <div className="page-staff-cell">
                              <span style={{ width: '20px', fontWeight: 700, color: '#94a3b8' }}>
                                {index === 0 ? '🥇' : index + 1}
                              </span>
                              <span className="page-mini-avatar">
                                {staff.name.charAt(0).toUpperCase()}
                              </span>
                              <span style={{ fontWeight: 600, color: 'var(--labelcolor)' }}>
                                {staff.name}
                              </span>
                            </div>
                          </td>
                          <td>{staff.invoicesDone}</td>
                          <td style={{ fontWeight: 600 }}>{formatCurrency(staff.salesAmount)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <span className="page-rating-pill">
                              {staff.rating} <i className="fa-solid fa-star"></i>
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer isSidebarOpen={isSidebarOpen} />
    </div>
  );
}

export default MyPerformance;