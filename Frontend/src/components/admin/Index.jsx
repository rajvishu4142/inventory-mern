import React, { useState } from 'react'
import Dashboard from './Dashboard';
import Header from '../includes/Header';
import Footer from '../includes/Footer';

const Index = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
            <div id="main" style={{ marginLeft: isSidebarOpen ? '200px' : '0', transition: 'margin-left 0.3s ease' }}>
                <Dashboard />
                <div style={{ height: '280px' }}></div>
            </div>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    )
}

export default Index