import React, { createContext, useState, useEffect } from 'react';
import { getMyId } from '../api/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(sessionStorage.getItem('accessToken'));
    const [userId, setUserId] = useState(sessionStorage.getItem('userId'));

    useEffect(() => {
        if (token) {
            sessionStorage.setItem('accessToken', token);
            // Fetch user ID if we have a token but no ID yet
            if (!userId) {
                getMyId()
                    .then(response => {
                        const fetchedUserId = response.data;
                        setUserId(fetchedUserId);
                        sessionStorage.setItem('userId', fetchedUserId);
                    })
                    .catch(() => {
                        // If token is invalid, log out
                        logout();
                    });
            }
        } else {
            sessionStorage.removeItem('accessToken');
            sessionStorage.removeItem('userId');
        }
    }, [token, userId]);

    const login = (newToken) => {
        setToken(newToken);
    };

    const logout = () => {
        setToken(null);
        setUserId(null);
    };

    const value = { token, userId, login, logout, isAuthenticated: !!token };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;