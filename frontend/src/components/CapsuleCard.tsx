import React, { useState } from 'react';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { Capsule } from '../types/data';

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
      onDelete(deletedCapsuleId);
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
            {/* The delete icon (only for creator) */}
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