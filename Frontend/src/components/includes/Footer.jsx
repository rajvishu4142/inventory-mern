import React from 'react';
import '../styles/Footer.css';
const Footer = ({ isSidebarOpen }) => {
    return (
        <footer className={`inventory-footer ${isSidebarOpen ? 'sidebar-open' : ''}`}>
            <div className="container">
                <p>&copy; 2026 Inventory Management System. All Rights Reserved.</p>
                <ul id="footer-ul">
                    <li><a href="#privacy">Privacy Policy</a></li>
                    <span className="divider">|</span>
                    <li><a href="#terms">Terms & Conditions</a></li>
                    <span className="divider">|</span>
                    <li><a href="#help">Help Center</a></li>
                </ul>
            </div>
            <h3 id="dev-by">Developed by "<b> Raj </b>"</h3>
        </footer>
    )
}
export default Footer
