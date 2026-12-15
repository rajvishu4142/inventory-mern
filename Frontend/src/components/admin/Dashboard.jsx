import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Dashboard.css';
import { apiFetch } from '../../apiFetch';

const API_BASE_URL = 'https://inventory-mern-i29q.onrender.com/api';

const fetchList = async (endpoint) => {
    const response = await apiFetch(`${API_BASE_URL}/${endpoint}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || `Unable to load ${endpoint}.`);

    const singularKeys = {
        products: 'product',
        suppliers: 'supplier',
        sales: 'sale',
        purchases: 'purchase',
        customers: 'customer',
        categories: 'category',
    };
    const records = Array.isArray(data) ? data : data[endpoint] || data[singularKeys[endpoint]];
    if (!Array.isArray(records)) throw new Error(`Invalid ${endpoint} response.`);
    return records;
};

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let isMounted = true;

        const loadStats = async () => {
            try {
                const [products, suppliers, sales, purchases, customers, categories] = await Promise.all([
                    fetchList('products'),
                    fetchList('suppliers'),
                    fetchList('sales'),
                    fetchList('purchases'),
                    fetchList('customers'),
                    fetchList('categories'),
                ]);

                if (isMounted) {
                    setStats({
                        totalProducts: products.length,
                        totalStocks: products.reduce((sum, product) => sum + (Number(product.quantity) || 0), 0),
                        totalSuppliers: suppliers.length,
                        totalSales: sales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0),
                        totalPurchases: purchases.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0),
                        lowStock: products.filter(product => Number(product.quantity) <= Number(product.minstock ?? 5)).length,
                        totalCustomers: customers.length,
                        totalCategories: categories.length,
                    });
                    setError('');
                }
            } catch (loadError) {
                console.error('Unable to load dashboard statistics:', loadError);
                if (isMounted) setError(loadError.message || 'Unable to load dashboard statistics.');
            }
        };

        loadStats();
        return () => { isMounted = false; };
    }, []);

    const displayValue = (value) => stats ? value.toLocaleString() : '—';
    const displayCurrency = (value) => stats
        ? `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : '—';

    return (
        <main id="main">
            {error && <div role="alert" className="alert alert-danger" style={{ marginTop: '20px', padding: '20px', textAlign: 'center', }}>{error}</div>}
            <div className="cards-containers">
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-blue">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                                <line x1="12" y1="22.08" x2="12" y2="12"></line>
                            </svg>
                        </div>
                        <div className="card-info" >
                            <span className="card-title">Total Products</span>
                            <h3 className="card-value">{displayValue(stats?.totalProducts)}</h3>
                        </div>
                    </div >
                    <a href="/RJInventory/admin/products" className="card-link">View all products &rarr;</a>
                </div>

                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
                    -------------------- TOTAL STOCK BELOW CODE------------
                    ||||||||||||||||||||||------------------- ||||||||||||||||||| */}


                {/* FETCHING TOTAL QUANTITY FROM PRODUCTS */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-green">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m7.5 4.27 9 5.15"></path>
                                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                                <path d="m3.3 7 8.7 5 8.7-5"></path>
                                <path d="M12 22V12"></path>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Stocks</span>
                            <h3 className="card-value">{displayValue(stats?.totalStocks)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/stocks" className="card-link">View stock &rarr;</Link>
                </div>



                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
                    -------------------- TOTAL SUPPLIERS BELOW CODE------------
                    ||||||||||||||||||||||------------------- ||||||||||||||||||| */}


                {/* FETCHING TOTAL SUPPLIERS FROM SUPPLIER */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-orange">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                                <circle cx="9" cy="7" r="4"></circle>
                                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Suppliers</span>
                            <h3 className="card-value">{displayValue(stats?.totalSuppliers)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/suppliers" className="card-link">View suppliers &rarr;</Link>
                </div>


                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
                    -------------------- TOTAL SALES BELOW CODE------------
                    ||||||||||||||||||||||------------------- ||||||||||||||||||| */}

                {/* FETCHING TOTAL SALE FROM SALES  */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-purple">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="9" cy="21" r="1"></circle>
                                <circle cx="20" cy="21" r="1"></circle>
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Sales</span>
                            <h3 className="card-value">{displayCurrency(stats?.totalSales)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/sales" className="card-link">View sales &rarr;</Link>
                </div>

                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
                    -------------------- TOTAL PURCHASES BELOW CODE------------
                    ||||||||||||||||||||||------------------- |||||||||||||||||||*/}

                {/* FETCHING SUM TOTAL AMOUNTS FROM PURCHASES */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-pink">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                                <line x1="3" y1="6" x2="21" y2="6"></line>
                                <path d="M16 10a4 4 0 0 1-8 0"></path>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Purchases</span>
                            <h3 className="card-value">{displayCurrency(stats?.totalPurchases)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/purchases" className="card-link">View purchases &rarr;</Link>
                </div>


                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
        -------------------- LOW STOCKS BELOW CODE------------
        ||||||||||||||||||||||------------------- |||||||||||||||||||
        */}


                {/* FETCHING ALL TOTAL STOCKS COUNT FROM PRODUCTS  */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-red">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                                <line x1="12" y1="9" x2="12" y2="13"></line>
                                <line x1="12" y1="17" x2="12.01" y2="17"></line>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Low Stock Alert</span>
                            <h3 className="card-value">{displayValue(stats?.lowStock)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/lowstock" className="card-link">View items &rarr;</Link>
                </div>

                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
        -------------------- TOTAL CUSTOMERS BELOW CODE------------
        ||||||||||||||||||||||------------------- |||||||||||||||||||
        */ }


                {/* FETCHING ALL TOTAL COUNT FROM CUSTOMERS  */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-indigo">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Customers</span>
                            <h3 className="card-value">{displayValue(stats?.totalCustomers)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/customers" className="card-link">View customers &rarr;</Link>
                </div>


                {/* <!-- /* |||||||||||||||||||||||-------------------------||||||||||||||||||||||||||||
        -------------------- TOTAL CATEGORIES BELOW CODE------------
        ||||||||||||||||||||||------------------- |||||||||||||||||||
        */ }

                {/* FETCHING ALL TOTAL COUNT FROM CATEGORIES  */}
                <div className="stat-card">
                    <div className="card-main">
                        <div className="card-icon icon-cyan">
                            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="7" height="7"></rect>
                                <rect x="14" y="3" width="7" height="7"></rect>
                                <rect x="14" y="14" width="7" height="7"></rect>
                                <rect x="3" y="14" width="7" height="7"></rect>
                            </svg>
                        </div>
                        <div className="card-info">
                            <span className="card-title">Total Categories</span>
                            <h3 className="card-value">{displayValue(stats?.totalCategories)}</h3>
                        </div>
                    </div>
                    <Link to="/RJInventory/admin/categories" className="card-link">View categories &rarr;</Link>
                </div>
            </div>
        </main>
    )
}

export default Dashboard
