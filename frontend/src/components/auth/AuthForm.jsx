import React, { useState } from 'react';
import { login, signup } from '../../api/authService';
import useAuth from '../../hooks/useAuth';
import './AuthForm.css';

function AuthForm() {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const auth = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            if (isLogin) {
                const response = await login(username, password);
                // Pass both the token AND the username to the context
                auth.login(response.data.accessToken, username);
            } else {
                await signup(username, password);
                // Switch to login form after successful signup
                setIsLogin(true);
                alert('Signup successful! Please log in.');
            }
        } catch (err) {
            setError(err.response?.data || 'An error occurred. Please try again.');
        }
    };

    return (
        <div className="auth-form-container">
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username"
                    required
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                />
                {error && <p className="error-message">{error}</p>}
                <button type="submit">{isLogin ? 'Login' : 'Sign Up'}</button>
            </form>
            <button className="toggle-button" onClick={() => setIsLogin(!isLogin)}>
                {isLogin ? 'Need an account? Sign Up' : 'Have an account? Login'}
            </button>
        </div>
    );
} // <-- **THIS WAS THE MISSING BRACE**

export default AuthForm;