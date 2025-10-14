import React from 'react';
import useAuth from '../../hooks/useAuth';
import './Navbar.css';

function Navbar() {
    const { logout } = useAuth();

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <span className="navbar-brand">Capstore</span>
                <button onClick={logout} className="logout-button">
                    Logout
                </button>
            </div>
        </nav>
    );
}

export default Navbar;