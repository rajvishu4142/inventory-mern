import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Header.css';

const Header = ({ isSidebarOpen, toggleSidebar }) => {
    // 1. Get the current user's role from sessionStorage
    const roleFolder = sessionStorage.getItem('role') || 'staff';
    const isAdmin = roleFolder === 'admin';
    const isStaff = roleFolder === 'staff';
    const loggedInName = (sessionStorage.getItem('name') || 'None').trim();

    return (
        <header className="top-header">
            <nav id='top-nav'>
                <div id='nav-logo'>
                    <button className="show" onClick={toggleSidebar}>&#9776;</button>
                    <input type="search" name="search" id="search" placeholder=' 🔍 Search Here...' />
                </div>
                <div id='top-nav-menu'>
                    {/* Updated to use dynamic roleFolder */}
                    {isStaff && (
                        <>
                            <li><Link to={`/RJInventory/staff/sales`} className="btn-top-nav">Sale Now</Link></li>
                        </>
                    )}
                    {isAdmin && (
                        <>
                            <li><Link to={`/RJInventory/admin/purchases`} className="btn-top-nav">Purchase Now</Link></li>
                        </>)}
                    <li><Link to="/RJInventory/logout" className="btn-top-nav">Logout</Link></li>
                    <li><div className="page-logo" style={{ backgroundColor: 'var(--sidebar)', }}>{loggedInName.charAt(0).toUpperCase()}</div></li>

                </div>
            </nav>

            <aside className="side-nav" id="sidenav" style={{ width: isSidebarOpen ? '200px' : '0' }}>
                <ul>
                    <button id='cross-icon' onClick={toggleSidebar}>&times;</button>

                    {/* Shared Links: Visible to both Admin and Staff */}
                    <li><Link to={`/RJInventory/${roleFolder}/dashboard`} className="btn-side-nav">🏠 Dashboard</Link></li>
                    <li><Link to={`/RJInventory/${roleFolder}/products`} className="btn-side-nav">📦 Products</Link></li>
                    <li><Link to={`/RJInventory/${roleFolder}/categories`} className="btn-side-nav">🏷 Categories</Link></li>

                    {/* Admin-Only Links: Hidden from Staff */}
                    {isAdmin && (
                        <>
                            <li><Link to="/RJInventory/admin/suppliers" className="btn-side-nav">🚚 Suppliers</Link></li>
                            <li><Link to="/RJInventory/admin/purchases" className="btn-side-nav">📥 Purchases</Link></li>
                        </>
                    )}

                    {/* Shared Links */}
                    <li><Link to={`/RJInventory/${roleFolder}/customers`} className="btn-side-nav">📤 Customers</Link></li>
                    <li><Link to={`/RJInventory/${roleFolder}/sales`} className="btn-side-nav">📤 Sales</Link></li>

                    {/* Admin-Only Links: Hidden from Staff */}
                    {isAdmin && (
                        <>
                            <li><Link to="/RJInventory/admin/stocks" className="btn-side-nav">🔄 Stocks</Link></li>
                            <li><Link to="/RJInventory/admin/reports" className="btn-side-nav">📊 Reports</Link></li>
                            <li><Link to="/RJInventory/admin/usersadd" className="btn-side-nav">👥 Users</Link></li>
                        </>
                    )}

                    <li><Link to="/RJInventory/logout" className="btn-side-nav">🚪 Logout</Link></li>
                </ul>
            </aside>
        </header>
    );
};

export default Header;