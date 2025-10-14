import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface DeleteConfirmationModalProps {
  capsuleId: number;
  onConfirm: (capsuleId: number) => void;
  onCancel: () => void;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ capsuleId, onConfirm, onCancel }) => {
  const { username } = useAuth();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // CRITICAL SECURITY STEP: We require the user's password and send it via Basic Auth
    // to force Spring Security to re-authenticate the user, verifying they are the
    // true owner initiating the deletion.

    try {
      // 1. Prepare Basic Auth header for verification
      const token = btoa(`${username}:${password}`);

      // 2. Send DELETE request with the necessary Authorization header
      await axios.delete(`http://localhost:8080/api/capsules/${capsuleId}`, {
        headers: {
          Authorization: `Basic ${token}`,
        },
        withCredentials: true // Ensure Redis Session cookie is sent too
      });

      // 3. Success: Notify parent component (HomePage) to update the list
      onConfirm(capsuleId);

    } catch (err: any) {
      // Handle errors like 403 (Forbidden/Wrong Password/Not Creator) or 404 (Not Found)
      const msg = err.response?.data || "Deletion failed due to network error.";
      setError(`Deletion failed: ${msg}`);
      console.error("Deletion API Error:", err.response || err);
    } finally {
      setLoading(false);
    }
  };

  return (
    // Note: You may need to add CSS for .modal-overlay and .modal-content
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Confirm Deletion</h2>
        <p>Are you sure you want to delete this capsule permanently? This action cannot be undone.</p>
        <p><strong>Please enter your password to confirm:</strong></p>

        <form onSubmit={handleDelete}>
          <input
            type="password"
            placeholder="Your Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
          {error && <p className="error">{error}</p>}
          <div className="form-actions">
            <button type="button" onClick={onCancel} disabled={loading}>Cancel</button>
            <button type="submit" className="delete-permanently-btn" disabled={loading}>
              {loading ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};