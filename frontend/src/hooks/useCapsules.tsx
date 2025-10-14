import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Capsule } from '../types/data.ts'; // <-- IF THIS FAILS, THE ISSUE IS DEEPER THAN WE CAN FIX HERE
export const useCapsules = () => {
    const { username, isLoggedIn } = useAuth();
    const [capsules, setCapsules] = useState<Capsule[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentNeo4jId, setCurrentNeo4jId] = useState<number | null>(null);

    // --- Core Fetching Function (Pulls all data from backend) ---
    const fetchDashboardData = useCallback(async () => {
        if (!isLoggedIn || !username) return;

        setLoading(true);
        setError(null);
        try {
            // 1. FETCH THE REAL USER ID (for filtering ownership)
            const userRes = await axios.get('http://localhost:8080/api/auth/me');
            const currentUserId = userRes.data;
            setCurrentNeo4jId(currentUserId);

            // 2. FETCH ALL CAPSULES USER HAS ACCESS TO (resolves state loss on refresh)
            const capsuleRes = await axios.get('http://localhost:8080/api/capsules/list-accesses');
            setCapsules(capsuleRes.data);

        } catch (error: any) {
            console.error("Failed to fetch dashboard data:", error);
            setError("Failed to load capsules. Please ensure the backend is running and you have access.");
            setCapsules([]);
        } finally {
            setLoading(false);
        }
    }, [isLoggedIn, username]);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const handleNewCapsule = (newCapsule: Capsule) => {
        setCapsules(prev => [...prev, newCapsule]);
    };

    const handleCapsuleDeleted = (deletedCapsuleId: number) => {
        setCapsules(prev => prev.filter(c => c.id !== deletedCapsuleId));
    };

    const myCapsules = capsules.filter(c => c.creatorId === currentNeo4jId);
    const otherCapsules = capsules.filter(c => c.creatorId !== currentNeo4jId);

    return {
        myCapsules,
        otherCapsules,
        loading,
        error,
        currentNeo4jId,
        handleNewCapsule,
        handleCapsuleDeleted,
        refresh: fetchDashboardData
    };
};