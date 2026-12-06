import React, { useState } from 'react'
import Header from '../includes/Header'
import Footer from '../includes/Footer'
import Dashboard from './Dashboard';
import Chart from './Chart';

const Index = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
            <main id="main" style={{ marginLeft: isSidebarOpen ? '200px' : '0', transition: 'margin-left 0.3s ease' }}>
                <Dashboard />
                <Chart />
            </main>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    )
}

export default Index