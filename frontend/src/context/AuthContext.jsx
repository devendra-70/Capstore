import React, { createContext, useState, useEffect } from 'react';
import { getMyId } from '../api/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(sessionStorage.getItem('accessToken'));
    const [userId, setUserId] = useState(sessionStorage.getItem('userId'));
    // --- ADDED ---
    const [username, setUsername] = useState(sessionStorage.getItem('username'));

    useEffect(() => {
        if (token) {
            sessionStorage.setItem('accessToken', token);
            if (!userId || !username) { // Also check for username
                getMyId()
                    .then(response => {
                        const fetchedUserId = response.data;
                        setUserId(fetchedUserId);
                        sessionStorage.setItem('userId', fetchedUserId);
                    })
                    .catch(() => {
                        logout();
                    });
            }
        } else {
            sessionStorage.removeItem('accessToken');
            sessionStorage.removeItem('userId');
            sessionStorage.removeItem('username'); // Clear username on logout
        }
    }, [token, userId, username]);

    // --- MODIFIED: Accept username on login ---
    const login = (newToken, newUsername) => {
        setToken(newToken);
        setUsername(newUsername);
        sessionStorage.setItem('username', newUsername); // Store username
    };

    const logout = () => {
        setToken(null);
        setUserId(null);
        setUsername(null); // Clear username state
    };

    // --- MODIFIED: Expose username in context value ---
    const value = { token, userId, username, login, logout, isAuthenticated: !!token };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;