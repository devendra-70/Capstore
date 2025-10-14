import React, { useState } from 'react';
import { createCapsule } from '../../api/capsuleService';
import Modal from '../shared/Modal';

function CreateCapsuleModal({ onClose, onCapsuleCreated }) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const response = await createCapsule(title, description);
            onCapsuleCreated(response.data); // Pass new capsule back to dashboard
        } catch (err) {
            setError('Failed to create capsule. Please try again.');
        }
    };

    return (
        <Modal onClose={onClose}>
            <h2>Create New Capsule</h2>
            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Capsule Title"
                    required
                />
                <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description (Optional)"
                />
                {error && <p style={{ color: '#e74c3c' }}>{error}</p>}
                <button type="submit" style={{ width: '100%', marginTop: '1rem' }}>
                    Create
                </button>
            </form>
        </Modal>
    );
}

export default CreateCapsuleModal;