import { useCallback, useEffect, useMemo, useState } from 'react';
import '../styles/AdminAction.css';
import Header from '../includes/Header';
import Footer from '../includes/Footer';
import { apiFetch } from '../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/products';

// Helper function to fetch products
const requestProducts = async () => {
    const response = await apiFetch(API_URL);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Unable to load products.');
    const results = Array.isArray(data) ? data : data.products;
    return Array.isArray(results) ? results : [];
};

function LowStock() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;

        const loadInitialData = async () => {
            setIsLoading(true);
            try {
                const productList = await requestProducts();
                if (isMounted) {
                    setProducts(productList);
                    setError('');
                }
            } catch (fetchError) {
                if (isMounted) {
                    console.error('Error fetching products:', fetchError);
                    setError(fetchError.message || 'Unable to connect to the server to load data.');
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadInitialData();
        return () => {
            isMounted = false;
        };
    }, []);

    const fetchProducts = useCallback(async () => {
        try {
            setProducts(await requestProducts());
            setError('');
        } catch (fetchError) {
            setError(fetchError.message || 'Unable to refresh products.');
        }
    }, []);

    const alertProducts = useMemo(() => {
        return products.filter((product) => {
            const status = String(product.status ?? '').trim().toLowerCase();
            const qty = Number(product.quantity);
            const minStock = Number(product.minstock ?? 5);
            return status === 'active'
                && Number.isFinite(qty)
                && qty >= 0
                && Number.isFinite(minStock)
                && qty <= minStock;
        });
    }, [products]);

    return (
        <div>
            <Header
                isSidebarOpen={isSidebarOpen}
                toggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
            />
            <main
                id="main"
                style={{
                    marginLeft: isSidebarOpen ? '220px' : '0',
                    transition: 'margin-left 0.3s ease',
                }}
            >
                <div className="container-header">
                    <div className="page-header" style={{ justifyContent: 'center' }}>
                        <div className="page-title">
                            <h3>
                                <i className="fa-solid fa-box" style={{ color: '#2563eb' }}></i>{' '}
                                Low Stock Alert
                            </h3>
                            <p>Active products that are Low Stock or Out of Stock.</p>
                        </div>
                    </div>

                    {error && (
                        <div role="alert" className="alert alert-danger">
                            {error}{' '}
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => {
                                    setIsLoading(true);
                                    fetchProducts().finally(() => setIsLoading(false));
                                }}
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Invoice Number</th>
                                        <th>Product Name</th>
                                        <th>Category</th>
                                        <th>Supplier</th>
                                        <th>Purchase Price</th>
                                        <th>Selling Price</th>
                                        <th>Quantity</th>
                                        <th>Stock Status</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr>
                                            <td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>
                                                Loading Products...
                                            </td>
                                        </tr>
                                    ) : alertProducts.length === 0 ? (
                                        <tr>
                                            <td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>
                                                No active low-stock or out-of-stock products found.
                                            </td>
                                        </tr>
                                    ) : (
                                        alertProducts.map((product) => (
                                            <tr key={product._id}>
                                                <td className="fw-bold" style={{ color: '#1e293b' }}>
                                                    {product.sku || '-'}
                                                </td>
                                                <td className="text-muted">{product.productname}</td>
                                                <td className="text-muted">
                                                    {product.category?.categoryName || 'N/A'}
                                                </td>
                                                <td className="text-muted">
                                                    {product.supplier?.supplierName || 'N/A'}
                                                </td>
                                                <td className="text-muted">₹{product.purchaseprice}</td>
                                                <td className="text-muted">₹{product.sellingprice}</td>
                                                <td className="text-muted">
                                                    {product.quantity} {product.unit}
                                                </td>
                                                <td>
                                                    {Number(product.quantity) === 0 ? (
                                                        <span className="badge" style={{ backgroundColor: '#fae0d0', color: '#f70606' }}>
                                                            Out of Stock
                                                        </span>
                                                    ) : (
                                                            <span className="badge" style={{ backgroundColor: '#efe1ce', color: '#f96909' }}>
                                                            Low Stock
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="badge badge-active">Active</span>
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

export default LowStock;