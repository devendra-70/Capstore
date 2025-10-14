import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

// --- Types ---
interface AuthContextType {
  isLoggedIn: boolean;
  username: string | null;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  signup: (credentials: { username: string; password: string }) => Promise<string>;
}

// Set a default empty context value
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- Auth Provider Component ---
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const navigate = useNavigate();

  // Helper function to set the Authorization header for all subsequent requests
  const setAuthHeader = (u: string, p: string) => {
    const token = btoa(`${u}:${p}`);
    axios.defaults.headers.common['Authorization'] = `Basic ${token}`;
  };

  // --- Session Restoration/Check (Basic, relies on session being active via cookie) ---
  useEffect(() => {
    // In a real app, you'd check a local storage token or attempt a protected GET call
    // Here, we rely on the user successfully logging in.
    const storedUsername = localStorage.getItem('username');
    if (storedUsername) {
      // Note: This relies purely on client-side state; a refresh needs re-auth for HTTP Basic
      // For cookie-based session, the browser handles re-auth.
      setUsername(storedUsername);
      setIsLoggedIn(true);
      // We don't store the password, so subsequent requests rely on the browser sending the SESSION cookie
      // or the user re-entering credentials for a new API call (which is fine for HTTP Basic auth model).
    }
  }, []);

  // --- API Methods ---

  const signup = async (credentials: { username: string; password: string }): Promise<string> => {
    try {
      // Signup is the only endpoint that doesn't need prior authorization
      await axios.post('http://localhost:8080/api/auth/signup', null, { params: credentials });
      return "SUCCESS_SIGNED_UP";
    } catch (error: any) {
      console.error('Signup failed:', error);
      return error.response?.data || "Signup failed unexpectedly.";
    }
  };

  const login = async (credentials: { username: string; password: string }) => {
    try {
      // 1. Set Auth header temporarily for the login test
      setAuthHeader(credentials.username, credentials.password);

      // 2. Hit the login-test endpoint to validate credentials and start Redis session
      // Spring Security handles the validation and Redis session creation here
      await axios.get('http://localhost:8080/api/auth/login-test');

      // 3. Update local state upon success
      localStorage.setItem('username', credentials.username);
      setUsername(credentials.username);
      setIsLoggedIn(true);

      // 4. Set the Authorization header for future session-based requests (browser manages cookie)
      // We keep the header blank after successful login to rely on the SESSION cookie
      // which the browser manages automatically.
      axios.defaults.headers.common['Authorization'] = '';

      navigate('/home');
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error('Invalid username or password.');
    }
  };

  const logout = async () => {
    try {
      // Hit the logout endpoint. This should invalidate the Redis session key.
      await axios.post('http://localhost:8080/logout');
    } catch (error) {
      // Log error but proceed with client-side cleanup
      console.warn('Server logout failed (possibly session already expired). Cleaning client state.');
    } finally {
      // Clean up client state
      localStorage.removeItem('username');
      setUsername(null);
      setIsLoggedIn(false);
      // Clear the axios header just in case
      axios.defaults.headers.common['Authorization'] = '';
      navigate('/login');
    }
  };

  const value = {
    isLoggedIn,
    username,
    login,
    logout,
    signup,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};