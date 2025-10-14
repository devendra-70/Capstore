import React, { useState } from 'react';
import axios from 'axios';
import {Capsule} from '../types/data.ts'
interface CreateCapsuleFormProps {
  onSuccess: (capsule: Capsule) => void;
  onClose: () => void;
}

export const CreateCapsuleForm: React.FC<CreateCapsuleFormProps> = ({ onSuccess, onClose }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // POST call to create the capsule (title/description via query params)
      const response = await axios.post('http://localhost:8080/api/capsules/create', null, {
        params: { title, description },
      });

      onSuccess(response.data); // Pass the new capsule data back to the home page
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create capsule.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-content">
      <h2>Create New Capsule</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Capsule Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <textarea
          placeholder="Description (Optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" onClick={onClose} disabled={loading}>Cancel</button>
          <button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
};