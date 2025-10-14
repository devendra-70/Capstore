import React, { useState, useEffect } from 'react';
import { listMyCapsules } from '../api/capsuleService';
import useAuth from '../hooks/useAuth';

function DashboardPage() {
    const [capsules, setCapsules] = useState([]);
    const [loading, setLoading] = useState(true);
    const { userId } = useAuth();

    useEffect(() => {
        listMyCapsules()
            .then(response => {
                setCapsules(response.data);
                setLoading(false);
            })
            .catch(error => {
                console.error("Failed to fetch capsules:", error);
                setLoading(false);
            });
    }, []);

    if (loading) return <p>Loading your capsules...</p>;

    return (
        <div>
            <h2>My Dashboard</h2>
            {capsules.length === 0 ? (
                <p>You don't have access to any capsules yet. Create one to get started!</p>
            ) : (
                <div>
                    {/* We will create the CapsuleCard component next */}
                    {capsules.map(capsule => (
                        <div key={capsule.id} style={{ border: '1px solid #444', padding: '1rem', margin: '1rem 0', borderRadius: '5px' }}>
                            <h3>{capsule.title}</h3>
                            <p>{capsule.description}</p>
                            <p>Owner ID: {capsule.creatorId} {String(capsule.creatorId) === String(userId) ? '(You)' : ''}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default DashboardPage;