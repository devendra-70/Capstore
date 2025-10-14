import React, { useState } from 'react';
import axios from 'axios';
import { Capsule } from '../types/data';

interface JoinCapsuleFormProps {
  onSuccess: (capsule: Capsule) => void;
  onClose: () => void;
}

export const JoinCapsuleForm: React.FC<JoinCapsuleFormProps> = ({ onSuccess, onClose }) => {
  const [shareToken, setShareToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage('');

    try {
      // GET call to request access (Step 1 of the moderated flow)
      const response = await axios.get(`http://localhost:8080/api/capsules/invite/${shareToken}`);

      // The backend returns a status message string on success (201/202)
      if (response.status === 201) {
        setStatusMessage(`Success: Request submitted! Waiting for approval.`);
      } else if (response.status === 200) {
         setStatusMessage('Success: You already have access to this capsule.');
         // Since the backend doesn't return the full capsule object on this endpoint,
         // we rely on the HomePage's next fetch to update the list.
      } else if (response.status === 202) {
         setStatusMessage('Status: Request is already pending approval.');
      }

    } catch (err: any) {
      const msg = err.response?.data || 'Failed to join capsule. Check the token.';
      setStatusMessage(`Error: ${msg}`);
      if (err.response?.status === 404) {
          setStatusMessage(`Error: Token not found.`);
      }
    } finally {
      setLoading(false);
      // Close after a brief delay
      setTimeout(() => onClose(), 3000);
    }
  };

  return (
    <div className="modal-content">
      <h2>Join Capsule</h2>
      <p>Enter the share token provided by the creator.</p>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Share Token (UUID)"
          value={shareToken}
          onChange={(e) => setShareToken(e.target.value)}
          required
        />
        {statusMessage && <p className={statusMessage.startsWith('Success') ? 'success' : 'error'}>{statusMessage}</p>}
        <div className="form-actions">
          <button type="button" onClick={onClose} disabled={loading}>Cancel</button>
          <button type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Request Access'}
          </button>
        </div>
      </form>
    </div>
  );
};