import { useCallback, useEffect, useState } from 'react';
import '../styles/AdminAction.css';
import Header from '../includes/Header';
import Footer from '../includes/Footer';
import { apiFetch } from '../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/sales';

function MyRecentEntry() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loggedInRole = sessionStorage.getItem('role');
  const isAdmin = loggedInRole === 'admin';

  const loadRecentSales = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch(API_URL);
      const salesData = await response.json();

      if (!response.ok) {
        throw new Error(salesData.message || 'Unable to load recent entries.');
      }

      const allSales = Array.isArray(salesData) ? salesData : salesData.sales || [];
      const loggedInName = (sessionStorage.getItem('name') || '').trim().toLowerCase();

      // Staff ko sirf apni recent entries dikhengi; Admin ko saari recent entries
      const filteredSales = isAdmin
        ? allSales
        : allSales.filter((sale) => {
          const saleCreator = String(sale.createdBy || '').trim().toLowerCase();
          return saleCreator === loggedInName;
        });

      // Sirf aakhiri 10 recent entries (backend pehle se createdAt: -1 sort bhej raha hai)
      setSales(filteredSales.slice(0, 10));
      setError('');
    } catch (loadError) {
      console.error('Unable to load recent entries:', loadError);
      setError('Unable to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadRecentSales();
  }, [loadRecentSales]);

  return (
    <div>
      <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <main id="main" style={{ marginLeft: isSidebarOpen ? '220px' : '0', transition: 'margin-left 0.3s ease' }}>
        <div className="container-header">
          <div className="page-header" style={{ justifyContent: 'center' }}>
            <div className="page-title">
              <h3>
                <i className="fa-solid fa-file-invoice-dollar" style={{ color: '#2563eb' }}></i>{' '}
                {isAdmin ? 'Recent Sales Entries' : 'My Recent Entries'}
              </h3>
              <p>Latest 10 Sales <b>Recent Entries</b> Information</p>
            </div>
          </div>

          {error && (
            <div role="alert" className="alert alert-danger">
              {error}{' '}
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadRecentSales}>
                Retry
              </button>
            </div>
          )}

          <div className="card">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Customer Name</th>
                    <th>Phone</th>
                    <th>Products</th>
                    <th>Sale Date</th>
                    <th>Total Amount</th>
                    <th>Payment Method</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>
                        Loading recent entries...
                      </td>
                    </tr>
                  ) : sales.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>
                        No recent entries found.
                      </td>
                    </tr>
                  ) : (
                    sales.map((sale) => (
                      <tr key={sale._id}>
                        <td className="fw-bold" style={{ color: '#1e293b' }}>{sale.invoiceNumber}</td>
                        <td>{sale.customer?.customerName || 'Unknown Customer'}</td>
                        <td>{sale.customer?.phone || '-'}</td>
                        <td>
                          {sale.items?.map((item) => item.product?.productname || 'Unknown Product').join(', ') || '-'}
                        </td>
                        <td>{sale.saleDate ? new Date(sale.saleDate).toLocaleDateString() : '-'}</td>
                        <td style={{ color: '#229405', fontWeight: '500' }}>
                          ₹{Number(sale.totalAmount || 0).toFixed(2)}
                        </td>
                        <td>
                          <span className="badge" style={{ background: '#e2e8f0', color: '#334155' }}>
                            {sale.paymentMethod?.toUpperCase()}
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
      </main>
      <Footer isSidebarOpen={isSidebarOpen} />
    </div>
  );
}

export default MyRecentEntry;