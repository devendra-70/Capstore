import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useAuth from './hooks/useAuth';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CapsuleDetailPage from './pages/CapsuleDetailPage';
import InviteHandlerPage from './pages/InviteHandlerPage';
import Navbar from './components/layout/Navbar';

function App() {
    const { isAuthenticated } = useAuth();

    return (
        <Router>
            {isAuthenticated && <Navbar />}
            <div className="container">
                <Routes>
                    <Route
                        path="/login"
                        element={!isAuthenticated ? <LoginPage /> : <Navigate to="/" />}
                    />
                    <Route
                        path="/"
                        element={isAuthenticated ? <DashboardPage /> : <Navigate to="/login" />}
                    />
                    <Route
                        path="/capsules/:capsuleId"
                        element={isAuthenticated ? <CapsuleDetailPage /> : <Navigate to="/login" />}
                    />
                    <Route
                        path="/invite/:token"
                        element={isAuthenticated ? <InviteHandlerPage /> : <Navigate to="/login" />}
                    />
                    {/* Redirect any other path to the main page */}
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
            </div>
        </Router>
    );
}

export default App;