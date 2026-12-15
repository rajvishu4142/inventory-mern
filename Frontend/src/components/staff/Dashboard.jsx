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
        sales: 'sale',
        customers: 'customer',
    };
    const records = Array.isArray(data) ? data : data[endpoint] || data[singularKeys[endpoint]];
    if (!Array.isArray(records)) throw new Error(`Invalid ${endpoint} response.`);
    return records;
};

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');

    const roleFolder = sessionStorage.getItem('role') || 'staff';
    const isAdmin = roleFolder === 'admin';
    const loggedInName = (sessionStorage.getItem('name') || '').trim().toLowerCase();

    useEffect(() => {
        let isMounted = true;

        const loadStats = async () => {
            try {
                const [products, sales, customers] = await Promise.all([
                    fetchList('products'),
                    fetchList('sales'),
                    fetchList('customers'),
                ]);

                // Staff sees only their own sales; Admin sees all sales
                const userSales = isAdmin
                    ? sales
                    : sales.filter((sale) => {
                        const saleCreator = String(sale.createdBy || '').trim().toLowerCase();
                        return saleCreator === loggedInName;
                    });

                // Today's sales from userSales
                const now = new Date();
                const todaySales = userSales.filter((sale) => {
                    if (!sale.saleDate) return false;
                    const saleDate = new Date(sale.saleDate);
                    return saleDate.getFullYear() === now.getFullYear()
                        && saleDate.getMonth() === now.getMonth()
                        && saleDate.getDate() === now.getDate();
                });

                // Last 10 recent entries total
                const last10Sales = userSales.slice(0, 10);

                // Monthly staff ranking (same logic as MyPerformance.jsx)
                const thisMonthsSales = sales.filter((sale) => {
                    if (!sale.saleDate) return false;
                    const saleDate = new Date(sale.saleDate);
                    return saleDate.getFullYear() === now.getFullYear()
                        && saleDate.getMonth() === now.getMonth();
                });

                const staffTotals = new Map();
                thisMonthsSales.forEach((sale) => {
                    const staffName = (
                        (typeof sale.createdBy === 'string' ? sale.createdBy : sale.createdBy?.name)
                        || sale.name
                        || 'Unknown Staff'
                    ).trim().toLowerCase();

                    staffTotals.set(staffName, (staffTotals.get(staffName) || 0) + (Number(sale.totalAmount) || 0));
                });

                const rankedStaff = [...staffTotals.entries()].sort((a, b) => b[1] - a[1]);
                const myRankIndex = rankedStaff.findIndex(([name]) => name === loggedInName);
                const myRank = myRankIndex >= 0 ? `Rank ${myRankIndex + 1}` : 'Rank —';

                if (isMounted) {
                    setStats({
                        totalProducts: products.length,
                        todaysSales: todaySales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0),
                        recent10Sales: last10Sales.reduce((sum, sale) => sum + (Number(sale.totalAmount) || 0), 0),
                        lowStock: products.filter((product) => Number(product.quantity) <= Number(product.minstock ?? 5)).length,
                        totalCustomers: customers.length,
                        myRank,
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
    }, [isAdmin, loggedInName]);

    const displayValue = (value) => stats ? value.toLocaleString() : '—';
    const displayCurrency = (value) => stats
        ? `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : '—';

    return (

        <div className="cards-containers" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            {error && (
                <div role="alert" className="alert alert-danger" style={{ marginTop: '20px', padding: '20px', textAlign: 'center' }}>
                    {error}
                </div>
            )}

            {/* TOTAL CUSTOMERS */}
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
                <Link to={`/RJInventory/${roleFolder}/customers`} className="card-link">View customers... &rarr;</Link>
            </div>

            {/* TODAY'S MY SALES */}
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
                        <span className="card-title">Today's My Sales</span>
                        <h3 className="card-value">{displayCurrency(stats?.todaysSales)}</h3>
                    </div>
                </div>
                <Link to={`/RJInventory/${roleFolder}/todaysale`} className="card-link">View sales... &rarr;</Link>
            </div>

            {/* LOW STOCK ALERT */}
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
                <Link to={`/RJInventory/${roleFolder}/lowstock`} className="card-link">View items... &rarr;</Link>
            </div>

            {/* TOTAL PRODUCTS */}
            <div className="stat-card">
                <div className="card-main">
                    <div className="card-icon icon-blue">
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                            <line x1="12" y1="22.08" x2="12" y2="12"></line>
                        </svg>
                    </div>
                    <div className="card-info">
                        <span className="card-title">Total Products</span>
                        <h3 className="card-value">{displayValue(stats?.totalProducts)}</h3>
                    </div>
                </div>
                <Link to={`/RJInventory/${roleFolder}/products`} className="card-link">View all products... &rarr;</Link>
            </div>

            {/* MY RECENT ENTRIES (LAST 10) */}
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
                        <span className="card-title">My Recent Entries</span>
                        <h3 className="card-value">{displayCurrency(stats?.recent10Sales)}</h3>
                    </div>
                </div>
                <Link to={`/RJInventory/${roleFolder}/MyRecentEntry`} className="card-link">View Recent Entries... &rarr;</Link>
            </div>

            {/* MY PERFORMANCE */}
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
                        <span className="card-title">My Performance</span>
                        <h3 className="card-value">{stats ? stats.myRank : '—'}</h3>
                    </div>
                </div>
                <Link to={`/RJInventory/${roleFolder}/MyPerformance`} className="card-link">View Performance... &rarr;</Link>
            </div>
        </div>
    );
};

export default Dashboard;