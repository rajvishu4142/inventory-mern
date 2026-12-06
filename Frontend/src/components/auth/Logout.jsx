import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Logout = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Clear user session, tokens, or local storage data
        // localStorage.removeItem();
        sessionStorage.clear();

        // Redirect to the login page
        navigate("/RJInventory/login");
    }, [navigate]);

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <p>Logging out...</p>
        </div>
    );
};

export default Logout;