import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

// --- Types ---
interface AuthContextType {
  isLoggedIn: boolean;
  username: string | null;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => void;
  signup: (credentials: { username: string; password: string }) => Promise<string>;
  getAuthHeader: () => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// --- Auth Provider Component ---
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const navigate = useNavigate();

  // --- JWT Storage Keys ---
  const JWT_KEY = 'capstore_jwt';
  const USER_KEY = 'capstore_user';

  // --- Helper to get Authorization Header ---
  const getAuthHeader = (): string => {
      const token = localStorage.getItem(JWT_KEY);
      return token ? `Bearer ${token}` : '';
  };

  // --- Axios Interceptor Setup ---
  useEffect(() => {
    axios.defaults.withCredentials = true;

    // Intercept every request to inject the Bearer Token
    const interceptor = axios.interceptors.request.use(config => {
        const token = localStorage.getItem(JWT_KEY);
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    }, error => {
        return Promise.reject(error);
    });

    // Cleanup function
    return () => {
        axios.interceptors.request.eject(interceptor);
    };
  }, []);


  // --- Session Restoration (Initial Load) ---
  useEffect(() => {
    const token = localStorage.getItem(JWT_KEY);
    const storedUsername = localStorage.getItem(USER_KEY);

    if (token && storedUsername) {
        // Since we are stateless, we assume a token in localStorage is valid until proven otherwise
        setUsername(storedUsername);
        setIsLoggedIn(true);
    }
    setLoadingInitial(false);
  }, []);


  // --- API Methods ---

  const signup = async (credentials: { username: string; password: string }): Promise<string> => {
    try {
      const encodedParams = {
        username: encodeURIComponent(credentials.username),
        password: encodeURIComponent(credentials.password)
      };

      // Sign-up uses query parameters
      await axios.post('http://localhost:8080/api/auth/signup', null, { params: encodedParams });

      return "SUCCESS_SIGNED_UP";
    } catch (error: any) {
      return error.response?.data || "Signup failed unexpectedly.";
    }
  };

  const login = async (credentials: { username: string; password: string }) => {
    try {
        // Login POSTs credentials as JSON body and receives the JWT token
        const response = await axios.post('http://localhost:8080/api/auth/login', credentials);
        const token = response.data.accessToken;

        // Store JWT and username
        localStorage.setItem(JWT_KEY, token);
        localStorage.setItem(USER_KEY, credentials.username);

        setUsername(credentials.username);
        setIsLoggedIn(true);

        navigate('/home');
    } catch (error) {
        // Throw simple error message for LoginPage to display
        throw new Error('Invalid username or password.');
    }
  };

  const logout = () => {
    // Logout is purely client-side (stateless token is simply discarded)
    localStorage.removeItem(JWT_KEY);
    localStorage.removeItem(USER_KEY);
    setUsername(null);
    setIsLoggedIn(false);
    navigate('/login');
  };

  const value = {
    isLoggedIn,
    username,
    login,
    logout,
    signup,
    getAuthHeader,
  };

  if (loadingInitial) {
    return <div>Verifying session...</div>;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};