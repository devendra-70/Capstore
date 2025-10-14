import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listMyCapsules } from '../api/capsuleService';
import useAuth from '../hooks/useAuth';
import CreateCapsuleModal from '../components/capsule/CreateCapsuleModal';
import JoinCapsuleModal from '../components/capsule/JoinCapsuleModal';
import './DashboardPage.css';

function DashboardPage() {
    const [capsules, setCapsules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
    const { userId } = useAuth();

    const fetchCapsules = () => {
        listMyCapsules()
            .then(response => {
                setCapsules(response.data);
            })
            .catch(error => {
                console.error("Failed to fetch capsules:", error);
            })
            .finally(() => {
                setLoading(false);
            });
    };

    useEffect(() => {
        fetchCapsules(); // Fetch initially
        const intervalId = setInterval(fetchCapsules, 10000); // Poll every 10 seconds
        return () => clearInterval(intervalId); // Cleanup on unmount
    }, []);

    const handleCapsuleCreated = (newCapsule) => {
        setCapsules(prevCapsules => [...prevCapsules, newCapsule]);
        setIsCreateModalOpen(false);
    };

    if (loading) return <p>Loading your capsules...</p>;

    return (
        <div>
            {isCreateModalOpen && (
                <CreateCapsuleModal
                    onClose={() => setIsCreateModalOpen(false)}
                    onCapsuleCreated={handleCapsuleCreated}
                />
            )}
            {isJoinModalOpen && (
                <JoinCapsuleModal onClose={() => setIsJoinModalOpen(false)} />
            )}

            <div className="dashboard-header">
                <h2>My Dashboard</h2>
                <div className="dashboard-actions">
                    <button className="join-button" onClick={() => setIsJoinModalOpen(true)}>Join Capsule</button>
                    <button onClick={() => setIsCreateModalOpen(true)}>+ Create New Capsule</button>
                </div>
            </div>

            {capsules.length === 0 ? (
                <p>You don't have access to any capsules yet. Create or join one to get started!</p>
            ) : (
                <div className="capsule-grid">
                    {/* --- THIS IS THE RESTORED SECTION --- */}
                    {capsules.map(capsule => (
                        <div key={capsule.id} className="capsule-card">
                            <h3>{capsule.title}</h3>
                            <p>{capsule.description}</p>
                            <div className="card-footer">
                                <span className="owner-tag">
                                    Owner: {String(capsule.creatorId) === String(userId) ? 'You' : 'Shared'}
                                </span>
                                <Link to={`/capsules/${capsule.id}`} className="view-button">
                                    View
                                </Link>
                            </div>
                        </div>
                    ))}
                    {/* --- END OF RESTORED SECTION --- */}
                </div>
            )}
        </div>
    );
}

export default DashboardPage;