import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, signup } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    if (isSigningUp) {
      // --- SIGN UP LOGIC ---
      const result = await signup({ username, password });

      if (result === "SUCCESS_SIGNED_UP") {
        setMessage('Sign up successful! Please log in.');
        setIsSigningUp(false);
      } else {
        // Handle custom backend error messages (e.g., "Username already taken.")
        setMessage(`Sign up failed: ${result}`);
      }
    } else {
      // --- LOGIN LOGIC ---
      try {
        await login({ username, password });
        // On success, AuthContext handles navigation to /home
      } catch (error: any) {
        // CRITICAL: Captures the error thrown by AuthContext (on failed validation)
        setMessage(error.message || 'Login failed. Check your credentials.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <h1>{isSigningUp ? 'Sign Up' : 'Login'}</h1>
      <form onSubmit={handleSubmit} className="auth-form">
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          disabled={loading}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Processing...' : (isSigningUp ? 'Create Account' : 'Log In')}
        </button>
      </form>
      {/* Display Success or Error Message to the user */}
      {message && <p className={`message ${message.startsWith('Success') ? 'success' : 'error'}`}>{message}</p>}

      <p className="toggle-auth">
        {isSigningUp ? 'Already have an account? ' : "Don't have an account? "}
        <a href="#" onClick={() => {
            setIsSigningUp(!isSigningUp);
            setMessage(''); // Clear message when switching forms
        }}>
          {isSigningUp ? 'Log In' : 'Sign Up'}
        </a>
      </p>
    </div>
  );
};