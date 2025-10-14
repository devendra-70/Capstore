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

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- Auth Provider Component ---
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true); // CRITICAL: State to block rendering until session check is done
  const navigate = useNavigate();

  useEffect(() => {
    const storedUsername = localStorage.getItem('username');

    // Set Axios to always send credentials (cookies) with cross-origin requests
    axios.defaults.withCredentials = true;

    if (storedUsername) {
      const verifySession = async () => {
        try {
          // The browser automatically sends the active SESSION cookie to the protected endpoint.
          // If the Redis key is valid, the server returns 200 OK.
          await axios.get('http://localhost:8080/api/auth/login-test');

          // SUCCESS: Redis session is active
          setUsername(storedUsername);
          setIsLoggedIn(true);
        } catch (error) {
          // FAILURE (e.g., 401 Unauthorized): Redis session expired.
          console.warn('Session check failed. Session expired on server.');
          localStorage.removeItem('username');
          setIsLoggedIn(false);
        } finally {
          // Allow the app to render regardless of the outcome
          setLoadingInitial(false);
        }
      };
      verifySession();
    } else {
      setLoadingInitial(false);
    }
  }, []);

  // --- API Methods ---

  const signup = async (credentials: { username: string; password: string }): Promise<string> => {
    try {
      // Encode parameters to securely handle symbols like '@'
      const encodedParams = {
        username: encodeURIComponent(credentials.username),
        password: encodeURIComponent(credentials.password)
      };

      await axios.post('http://localhost:8080/api/auth/signup', null, { params: encodedParams });

      return "SUCCESS_SIGNED_UP";
    } catch (error: any) {
      return error.response?.data || "Signup failed unexpectedly.";
    }
  };

  const login = async (credentials: { username: string; password: string }) => {
    try {
      // Set Auth header temporarily for the login test
      const token = btoa(`${credentials.username}:${credentials.password}`);
      axios.defaults.headers.common['Authorization'] = `Basic ${token}`;

      // Validate credentials and start Redis session (browser manages cookie)
      await axios.get('http://localhost:8080/api/auth/login-test');

      // Clear header to rely on browser-managed SESSION cookie
      axios.defaults.headers.common['Authorization'] = '';

      localStorage.setItem('username', credentials.username);
      setUsername(credentials.username);
      setIsLoggedIn(true);
      navigate('/home');
    } catch (error) {
      // Clear header and re-throw error for display on LoginPage
      axios.defaults.headers.common['Authorization'] = '';
      throw new Error('Invalid username or password.');
    }
  };

  const logout = async () => {
    try {
      // Invalidate the session in Redis
      await axios.post('http://localhost:8080/logout');
    } catch (error) {
      console.warn('Server logout failed (clearing client state anyway).');
    } finally {
      localStorage.removeItem('username');
      setUsername(null);
      setIsLoggedIn(false);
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

  // CRITICAL: Block rendering of the app until the session check is complete
  if (loadingInitial) {
    return <div>Verifying session...</div>;
  }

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