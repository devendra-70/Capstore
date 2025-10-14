import React from 'react'; // This line is now fixed
import AuthForm from '../components/auth/AuthForm';
import './LoginPage.css';

function LoginPage() {
    return (
        <div className="login-page-container">
            <div className="login-form-wrapper">
                <h1>Welcome to Capstore</h1>
                <p>Securely store and share your files.</p>
                <AuthForm />
            </div>
        </div>
    );
}

export default LoginPage;