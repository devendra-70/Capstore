import React, { useState } from 'react';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

// --- Types ---
interface Capsule {
    id: number;
    title: string;
    description: string;
    shareToken: string; // Still exists in the prop, but we won't display it
}

interface CapsuleCardProps {
    capsule: Capsule;
    isCreator: boolean;
    onClick: () => void;
    onDelete: (capsuleId: number) => void;
}

export const CapsuleCard: React.FC<CapsuleCardProps> = ({ capsule, isCreator, onClick, onDelete }) => {
  const [showModal, setShowModal] = useState(false);

  // Called when the modal successfully deletes the capsule
  const handleConfirmedDelete = (deletedCapsuleId: number) => {
      onDelete(deletedCapsuleId); // Notify HomePage to remove from list
      setShowModal(false);
  };

  return (
    <>
      <div className="capsule-card" onClick={onClick}>
        <div className="card-header">
            <h3>{capsule.title}</h3>
            <p className="description">{capsule.description}</p>
        </div>

        {isCreator && (
          <div className="capsule-actions">
            {/* REMOVED: <p className="share-token-display">Token: {capsule.shareToken.substring(0, 8)}...</p> */}

            {/* The delete icon (only for creator) remains */}
            <button className="delete-btn" onClick={(e) => {
                e.stopPropagation();
                setShowModal(true);
            }}>
              🗑️
            </button>
          </div>
        )}
      </div>

      {/* Renders the deletion modal when state is true */}
      {showModal && (
        <DeleteConfirmationModal
          capsuleId={capsule.id}
          onConfirm={handleConfirmedDelete}
          onCancel={() => setShowModal(false)}
        />
      )}
    </>
  );
};