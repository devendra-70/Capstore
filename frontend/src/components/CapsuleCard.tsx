import React from 'react';
import { Link } from 'react-router-dom';

interface Capsule {
  id: number;
  title: string;
  description: string;
  shareToken: string;
}

interface CapsuleCardProps {
  capsule: Capsule;
  isCreator: boolean;
  onClick: () => void;
}

export const CapsuleCard: React.FC<CapsuleCardProps> = ({ capsule, isCreator, onClick }) => {
  return (
    <div className="capsule-card" onClick={onClick}>
      <h3>{capsule.title}</h3>
      <p>{capsule.description}</p>
      {isCreator && (
        <div className="capsule-actions">
          <p className="share-token-display">Token: {capsule.shareToken.substring(0, 8)}...</p>
          <button className="delete-btn">🗑️</button>
        </div>
      )}
    </div>
  );
};