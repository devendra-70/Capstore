import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getShareLink, getUsersWithAccess, getPendingRequests, approveRequest, revokeUserAccess, deleteCapsule } from '../../api/capsuleService';
import Modal from '../shared/Modal';
import './AccessManager.css';
import useAuth from '../../hooks/useAuth';

function AccessManager({ capsule, onClose }) {
    const navigate = useNavigate();
    const { username: currentUsername } = useAuth();
    const [shareCode, setShareCode] = useState('');
    const [users, setUsers] = useState([]);
    const [requests, setRequests] = useState([]);

    useEffect(() => {
        const fetchAccessData = () => {
            getUsersWithAccess(capsule.id).then(res => setUsers(res.data));
            getPendingRequests(capsule.id).then(res => setRequests(res.data));
        };
        fetchAccessData();
        const intervalId = setInterval(fetchAccessData, 5000);
        return () => clearInterval(intervalId);
    }, [capsule.id]);

    const handleGetShareLink = async () => {
        const res = await getShareLink(capsule.id);
        const urlParts = res.data.split('/');
        const code = urlParts[urlParts.length - 1];
        setShareCode(code);
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(shareCode);
        alert('Access code copied to clipboard!');
    };

    const handleOpenLink = () => {
        const frontendUrl = `http://localhost:5173/invite/${shareCode}`;
        window.open(frontendUrl, '_blank');
    };

    const handleApprove = async (requestId) => {
        await approveRequest(requestId);
        getUsersWithAccess(capsule.id).then(res => setUsers(res.data));
        setRequests(requests.filter(req => req.id !== requestId));
    };

    const handleRevoke = async (usernameToRevoke) => {
        if (window.confirm(`Are you sure you want to revoke access for ${usernameToRevoke}?`)) {
            await revokeUserAccess(capsule.id, usernameToRevoke);
            setUsers(users.filter(user => user !== usernameToRevoke));
        }
    };

    const handleDeleteCapsule = async () => {
        if (window.confirm('DANGER: Are you sure you want to permanently delete this capsule and all its files? This cannot be undone.')) {
            try {
                await deleteCapsule(capsule.id);
                alert('Capsule deleted successfully.');
                navigate('/');
            } catch (error) {
                alert('Failed to delete capsule.');
                console.error(error);
            }
        }
    };

    const otherUsers = users.filter(user => user !== currentUsername);

    return (
        <Modal onClose={onClose}>
            <h2>Manage "{capsule.title}"</h2>

            <div className="manager-section">
                <h4>Share Capsule</h4>
                {!shareCode ? (
                    <button onClick={handleGetShareLink}>Generate Access Code</button>
                ) : (
                    <div className="share-code-container">
                        <input type="text" readOnly value={shareCode} className="share-link-input" />
                        <div className="share-code-actions">
                            <button onClick={handleCopyCode}>Copy Code</button>
                            <button className="open-link-btn" onClick={handleOpenLink}>Open Invite Link</button>
                        </div>
                    </div>
                )}
            </div>

            <div className="manager-section">
                <h4>Pending Requests ({requests.length})</h4>
                {requests.length > 0 ? (
                    <ul className="user-list">
                        {requests.map(req => (
                            <li key={req.id}>
                                <span>{req.username}</span>
                                <div className="user-actions">
                                    <button className="approve" onClick={() => handleApprove(req.id)}>Approve</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : <p>No pending requests.</p>}
            </div>

            <div className="manager-section">
                <h4>Users with Access ({users.length})</h4>
                <ul className="user-list">
                    <li>
                        <span>{currentUsername}</span>
                        <span className="owner-status-tag">Owner</span>
                    </li>
                    {otherUsers.map(username => (
                        <li key={username}>
                            <span>{username}</span>
                            <div className="user-actions">
                                <button className="revoke" onClick={() => handleRevoke(username)}>Revoke</button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="manager-section danger-zone">
                <h4>Danger Zone</h4>
                <button className="delete" onClick={handleDeleteCapsule}>Delete Capsule</button>
            </div>
        </Modal>
    );
}

export default AccessManager;