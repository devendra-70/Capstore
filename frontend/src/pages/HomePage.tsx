import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// --- Component Imports ---
import { CreateCapsuleForm } from '../components/CreateCapsuleForm';
import { JoinCapsuleForm } from '../components/JoinCapsuleForm';
import { CapsuleCard } from '../components/CapsuleCard';

// --- Types ---
interface Capsule {
  id: number;
  title: string;
  description: string;
  shareToken: string;
  creatorId: number;
}

// --- Main Page Component ---
export const HomePage: React.FC = () => {
  const { username, logout } = useAuth();
  const navigate = useNavigate();

  const [capsules, setCapsules] = useState<Capsule[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // State holds the actual Neo4j ID of the logged-in user (for filtering)
  const [currentNeo4jId, setCurrentNeo4jId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Data Fetching Logic (Persistence Fix) ---
  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
        // 1. FETCH THE REAL USER ID (Backend: /api/auth/me)
        const userRes = await axios.get('http://localhost:8080/api/auth/me');
        const currentUserId = userRes.data; // This is the Long ID from Neo4j
        setCurrentNeo4jId(currentUserId);

        // 2. FETCH ALL CAPSULES USER HAS ACCESS TO (Backend: /api/capsules/list-accesses)
        const capsuleRes = await axios.get('http://localhost:8080/api/capsules/list-accesses');
        // This data now persists across refreshes because it's fetched live from Neo4j
        setCapsules(capsuleRes.data);

    } catch (error: any) {
        console.error("Failed to fetch dashboard data:", error);
        setError("Failed to load capsules: " + (error.message || "Network Error"));
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch data if the user is authenticated
    if (username) {
        fetchDashboardData();
    }
  }, [username]);

  const handleCapsuleCreated = (newCapsule: Capsule) => {
    // Add the new capsule to state instantly
    setCapsules(prev => [...prev, newCapsule]);
    setShowCreateForm(false);
  };

  const handleCapsuleJoined = (joinedCapsule: Capsule) => {
    setCapsules(prev => [...prev, joinedCapsule]);
    setShowJoinForm(false);
  };

  const handleCapsuleDeleted = (deletedCapsuleId: number) => {
      // Handler to remove deleted capsule from UI
      setCapsules(prev => prev.filter(c => c.id !== deletedCapsuleId));
  };


  // Filtering Logic: Uses the real fetched Neo4j ID
  const myCapsules = capsules.filter(c => c.creatorId === currentNeo4jId);
  const otherCapsules = capsules.filter(c => c.creatorId !== currentNeo4jId);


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
                    onDelete={handleCapsuleDeleted} // Pass handler for simplicity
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
            onSuccess={handleCapsuleCreated}
            onClose={() => setShowCreateForm(false)}
          />
        </div>
      )}
      {showJoinForm && (
        <div className="modal">
          <JoinCapsuleForm
            onSuccess={handleCapsuleJoined}
            onClose={() => setShowJoinForm(false)}
          />
        </div>
      )}
    </div>
  );
};