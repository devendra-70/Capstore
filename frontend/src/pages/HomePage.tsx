import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useCapsules } from '../hooks/useCapsules';

// --- Component Imports ---
import { CreateCapsuleForm } from '../components/CreateCapsuleForm';
import { JoinCapsuleForm } from '../components/JoinCapsuleForm';
import { CapsuleCard } from '../components/CapsuleCard';

// --- Types ---
import { Capsule } from '../types/data';


// --- Main Page Component ---
export const HomePage: React.FC = () => {
  const { username, logout } = useAuth();
  const navigate = useNavigate();

  const {
    myCapsules,
    otherCapsules,
    loading,
    error,
    handleNewCapsule,
    handleCapsuleDeleted
  } = useCapsules();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);

  return (
    <div className="home-container">
      <header>
        <h1>Capstore Dashboard</h1>
        <div className="flex items-center">
          <p className="mr-4">Welcome, **{username}**!</p>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="p-4 grid grid-cols-2 gap-8">
        {error && <p className="error">Error: {error}</p>}
        {loading ? (
          <p>Loading capsules...</p>
        ) : (
          <>
            {/* --- My Capsules Section --- */}
            <section>
              <h2>My Capsules ({myCapsules.length})</h2>
              <div className="grid-container">
                {myCapsules.map(c => (
                  <CapsuleCard
                    key={c.id}
                    capsule={c}
                    isCreator={true}
                    onClick={() => navigate(`/capsule/${c.id}`)}
                    onDelete={handleCapsuleDeleted}
                  />
                ))}
                {myCapsules.length === 0 && <p>You haven't created any capsules yet.</p>}
              </div>
            </section>

            {/* --- Other Capsules Section --- */}
            <section>
              <h2>Other Capsules ({otherCapsules.length})</h2>
              <div className="grid-container">
                {otherCapsules.map(c => (
                  <CapsuleCard
                    key={c.id}
                    capsule={c}
                    isCreator={false}
                    onClick={() => navigate(`/capsule/${c.id}`)}
                    onDelete={handleCapsuleDeleted}
                  />
                ))}
                {otherCapsules.length === 0 && <p>No capsules have been shared with you.</p>}
              </div>
            </section>
          </>
        )}
      </main>

      {/* --- Action Icons (Bottom Right) --- */}
      <div className="action-buttons">
        <button className="action-btn join-capsule-btn" onClick={() => setShowJoinForm(true)}>🔗</button>
        <button className="action-btn create-capsule-btn" onClick={() => setShowCreateForm(true)}>➕</button>
      </div>

      {/* --- Modals for Forms --- */}
      {showCreateForm && (
        <div className="modal">
          <CreateCapsuleForm
            onSuccess={handleNewCapsule}
            onClose={() => setShowCreateForm(false)}
          />
        </div>
      )}
      {showJoinForm && (
        <div className="modal">
          <JoinCapsuleForm
            onSuccess={handleNewCapsule}
            onClose={() => setShowJoinForm(false)}
          />
        </div>
      )}
    </div>
  );
};