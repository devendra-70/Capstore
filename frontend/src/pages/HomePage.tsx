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

  // NEW STATE: Holds the actual Neo4j ID of the logged-in user
  const [currentNeo4jId, setCurrentNeo4jId] = useState<number | null>(null);

  // --- Data Fetching Logic ---
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
        // 1. FETCH THE REAL USER ID (Backend: /api/auth/me)
        const userRes = await axios.get('http://localhost:8080/api/auth/me');
        const currentUserId = userRes.data; // This is the Long ID from Neo4j
        setCurrentNeo4jId(currentUserId);

        // 2. FETCH ALL CAPSULES USER HAS ACCESS TO (Backend: /api/capsules/list-accesses)
        const capsuleRes = await axios.get('http://localhost:8080/api/capsules/list-accesses');
        setCapsules(capsuleRes.data);

    } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        setError("Failed to load dashboard data.");
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch data if the user is authenticated
    if (username) {
        fetchDashboardData();
    }
  }, [username]); // Rerun fetch when user logs in

  const handleCapsuleCreated = (newCapsule: Capsule) => {
    // Add the new capsule to state instantly
    setCapsules(prev => [...prev, newCapsule]);
    setShowCreateForm(false);
  };

  const handleCapsuleJoined = (joinedCapsule: Capsule) => {
    setCapsules(prev => [...prev, joinedCapsule]);
    setShowJoinForm(false);
  };

  // FIX: Filter Logic uses the real fetched ID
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
        {/* Link Icon for Joining Capsule */}
        <button className="action-btn join-capsule-btn" onClick={() => setShowJoinForm(true)}>🔗</button>

        {/* Plus Icon for Creating Capsule */}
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