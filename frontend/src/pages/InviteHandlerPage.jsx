import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { handleInviteToken } from '../api/capsuleService';

function InviteHandlerPage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [message, setMessage] = useState('Processing your invitation...');

    useEffect(() => {
        handleInviteToken(token)
            .then(response => {
                setMessage(response.data); // e.g., "Success: Access request submitted..."
            })
            .catch(error => {
                setMessage(error.response?.data || "Error: Invalid or expired link.");
            })
            .finally(() => {
                // Redirect back to dashboard after a few seconds
                setTimeout(() => navigate('/'), 3000);
            });
    }, [token, navigate]);

    return (
        <div style={{ textAlign: 'center', marginTop: '4rem' }}>
            <h2>Invitation Status</h2>
            <p>{message}</p>
            <p>Redirecting you to the dashboard shortly...</p>
        </div>
    );
}

export default InviteHandlerPage;