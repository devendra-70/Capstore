import React, { useState } from 'react';
import axios from 'axios';

interface JoinCapsuleFormProps {
  onSuccess: (capsule: any) => void;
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
      // API call to request access (Step 1 of the moderated flow)
      const response = await axios.get(`http://localhost:8080/api/capsules/invite/${shareToken}`);

      // The backend returns a status message string: SUCCESS_REQUEST_SUBMITTED, etc.
      // We rely on the 200/201/202 status for success.

      if (response.status === 201 || response.status === 202 || response.status === 200) {
        setStatusMessage(`Request Status: ${response.data}. Please wait for creator approval.`);
        // Note: In a real app, this would refresh the dashboard later upon approval.
        // For now, we close and inform the user.
        setTimeout(() => onClose(), 3000);
      } else {
        setStatusMessage('Request failed with unknown status.');
      }

    } catch (err: any) {
      const msg = err.response?.data || 'Failed to join capsule. Check the token.';
      setStatusMessage(`Error: ${msg}`);
    } finally {
      setLoading(false);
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