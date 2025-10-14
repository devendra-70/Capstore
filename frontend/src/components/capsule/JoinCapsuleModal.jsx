import React, { useState } from 'react';
import { handleInviteToken } from '../../api/capsuleService';
import Modal from '../shared/Modal';

function JoinCapsuleModal({ onClose }) {
    const [token, setToken] = useState('');
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setIsError(false);

        try {
            const response = await handleInviteToken(token);
            setMessage(response.data); // e.g., "Success: Access request submitted..."
            setTimeout(onClose, 2500); // Close modal after showing success message
        } catch (err) {
            setIsError(true);
            setMessage(err.response?.data || "Failed to submit request.");
        }
    };

    return (
        <Modal onClose={onClose}>
            <h2>Join a Capsule</h2>
            <p>Enter the access code provided by the capsule owner.</p>
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste access code here"
                    required
                />
                {message && (
                    <p style={{ color: isError ? '#e74c3c' : '#2ecc71', textAlign: 'center' }}>
                        {message}
                    </p>
                )}
                <button type="submit" style={{ width: '100%', marginTop: '1rem' }}>
                    Request Access
                </button>
            </form>
        </Modal>
    );
}

export default JoinCapsuleModal;