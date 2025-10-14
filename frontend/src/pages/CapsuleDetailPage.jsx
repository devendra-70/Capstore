import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { getCapsuleFiles, uploadFiles, deleteFile, listMyCapsules } from '../api/capsuleService';
import AccessManager from '../components/capsule/AccessManager';
import './CapsuleDetailPage.css';

function CapsuleDetailPage() {
    const { capsuleId } = useParams();
    const { userId } = useAuth();

    const [capsule, setCapsule] = useState(null);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isManagerOpen, setIsManagerOpen] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const capsulesRes = await listMyCapsules();
                const currentCapsule = capsulesRes.data.find(c => String(c.id) === capsuleId);
                setCapsule(currentCapsule);

                if (currentCapsule) {
                    const filesRes = await getCapsuleFiles(capsuleId);
                    setFiles(filesRes.data);
                }
            } catch (error) {
                console.error("Failed to fetch capsule data:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [capsuleId]);

    const isOwner = capsule && String(userId) === String(capsule.creatorId);

    const handleFileUpload = async (event) => {
        const uploadedFiles = Array.from(event.target.files);
        if (uploadedFiles.length === 0) return;

        const res = await uploadFiles(capsuleId, uploadedFiles);
        setFiles(currentFiles => [...currentFiles, ...res.data]);
    };

    const handleDeleteFile = async (fileId) => {
        if (window.confirm("Are you sure you want to delete this file?")) {
            await deleteFile(fileId);
            setFiles(files.filter(f => f.id !== fileId));
        }
    };

    if (loading) return <p>Loading capsule...</p>;

    if (!capsule) {
        return (
            <div className="access-denied-container">
                <h2>Access Denied</h2>
                <p>The capsule was not found or your access has been revoked.</p>
                <Link to="/" className="dashboard-link-button">
                    Go to Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div>
            {isManagerOpen && <AccessManager capsule={capsule} onClose={() => setIsManagerOpen(false)} />}

            <div className="detail-header">
                <div>
                    <Link to="/" className="back-link">&larr; Back to Dashboard</Link>
                    <h2>{capsule.title}</h2>
                    <p>{capsule.description}</p>
                </div>
                {isOwner && (
                    <button className="manage-button" onClick={() => setIsManagerOpen(true)}>
                        Manage Access
                    </button>
                )}
            </div>

            <div className="file-section">
                <h3>Files</h3>
                <div className="file-upload-wrapper">
                    <label htmlFor="file-upload" className="custom-file-upload">
                        + Upload Files
                    </label>
                    <input id="file-upload" type="file" multiple onChange={handleFileUpload} />
                </div>

                <div className="file-grid">
                    {files.map(file => (
                        <div key={file.id} className="file-card">
                            <img
                                src={`/api/capsules/download/${file.id}`}
                                alt={file.originalFileName}
                                className="file-preview"
                            />
                            <p className="file-name">{file.originalFileName}</p>
                            <button className="delete-file-btn" onClick={() => handleDeleteFile(file.id)}>Delete</button>
                        </div>
                    ))}
                </div>
                {files.length === 0 && <p>This capsule is empty. Upload some files!</p>}
            </div>
        </div>
    );
}

export default CapsuleDetailPage;