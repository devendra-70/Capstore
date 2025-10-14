import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (isLoggedIn) {
      navigate('/home');
    }
  }, [isLoggedIn, navigate]);

  return (
    <div className="landing-container">
      <h1>Welcome to Capstore!</h1>
      <p>Your secure, polyglot data storage service.</p>
      <div className="auth-links">
        <Link to="/login">
          <button>Login / Sign Up</button>
        </Link>
      </div>
    </div>
  );
};