import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// --- Types (Stubs for complexity) ---
interface Capsule { id: number; title: string; description: string; creatorId: number; shareToken: string; }
interface FileMetadata { id: string; originalFileName: string; fileSize: number; uploadedAt: string; }
interface UserAccess { username: string; accessId: number; isCreator: boolean; }
interface PendingAccess { id: number; requestingUsername: string; requestedAt: string; }


// --- Main Detail Page Component ---
export const CapsuleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { username } = useAuth();
  const navigate = useNavigate();

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [accessors, setAccessors] = useState<UserAccess[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingAccess[]>([]);
  const [hoveredFile, setHoveredFile] = useState<FileMetadata | null>(null);

  const isCreator = username === accessors.find(a => a.isCreator)?.username;
  const capsuleId = Number(id);

  // --- Data Fetching Logic (Stubs for multiple required endpoints) ---
  const fetchCapsuleData = async () => {
    // 1. Fetch Capsule Details (Backend TODO: GET /api/capsules/{id})
    // 2. Fetch Files (Backend TODO: GET /api/capsules/{id}/files-metadata)
    // 3. Fetch Accessors (Backend TODO: GET /api/capsules/{id}/users-with-access)
    // 4. Fetch Pending Requests (Backend TODO: GET /api/capsules/{id}/pending-requests)

    // STUB DATA:
    setCapsule({ id: capsuleId, title: 'Project X', description: 'Internal Docs', creatorId: 0, shareToken: 'XYZ-123' });
    setAccessors([
      { username: 'charlie', accessId: 0, isCreator: true },
      { username: 'dev', accessId: 1, isCreator: false },
    ]);
    setFiles([
      { id: '1', originalFileName: 'photo_a.jpg', fileSize: 1024, uploadedAt: '2025-01-01T10:00:00Z' },
      { id: '2', originalFileName: 'gif_b.gif', fileSize: 2048, uploadedAt: '2025-01-01T11:00:00Z' },
    ]);
  };

  useEffect(() => {
    if (id) {
      fetchCapsuleData();
    }
  }, [id]);

  // --- File Handler Logic ---
  const handleFileDownload = (fileId: string) => {
    window.location.href = `http://localhost:8080/api/capsules/download/${fileId}`;
  };

  const handleBulkDownload = () => {
    window.location.href = `http://localhost:8080/api/capsules/${capsuleId}/download-zip`;
  };

  // --- Moderation Logic (TODO: Implement POST/DELETE calls) ---
  const handleGrantAccess = (pendingId: number) => {
    console.log(`Granting access for pending ID: ${pendingId}`);
    // *BACKEND TODO: POST /api/capsules/approve/{pendingId}*
    // On success: remove from pending list, add to accessors list.
  };

  const handleRevokeAccess = (targetUsername: string) => {
    console.log(`Revoking access for user: ${targetUsername}`);
    // *BACKEND TODO: DELETE /api/capsules/{id}/revoke-access/{targetUsername}*
    // On success: remove from accessors list.
  };

  if (!capsule) return <div>Loading...</div>;

  return (
    <div className="capsule-detail-page">
      <header>
        <button onClick={() => navigate('/home')}>← Back to Home</button>
        <h1>{capsule.title}</h1>
        <button onClick={handleBulkDownload} className="bulk-download-btn">
          ⬇️ Download All (.zip)
        </button>
      </header>

      <main className="p-4 grid grid-cols-4 gap-8">
        {/* --- Left Column: Access Panel --- */}
        <div className="col-span-1 access-panel border-r p-4">
          <h3>Authorized Users</h3>
          <ul className="user-list">
            {accessors.map(a => (
              <li key={a.username} className="flex justify-between items-center">
                {a.username} {a.isCreator && <span>(Creator)</span>}
                {isCreator && !a.isCreator && (
                  <button onClick={() => handleRevokeAccess(a.username)} className="revoke-btn">
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>

          {/* Pending Requests (Only visible to creator) */}
          {isCreator && pendingRequests.length > 0 && (
            <div className="pending-section mt-8">
              <h3>Pending Requests</h3>
              <ul>
                {pendingRequests.map(p => (
                  <li key={p.id} className="flex justify-between items-center">
                    {p.requestingUsername}
                    <button onClick={() => handleGrantAccess(p.id)} className="grant-btn">
                      Grant
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Creator Info/Share Code */}
          {isCreator && (
            <div className="share-section mt-8">
              <h4>Share Code:</h4>
              <p className="font-mono bg-gray-100 p-2 break-all">{capsule.shareToken}</p>
            </div>
          )}
        </div>

        {/* --- Right Column: Image Grid --- */}
        <div className="col-span-3 image-content p-4">
          <h3>Images ({files.length})</h3>
          <div className="upload-grid">
            {files.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).map(file => (
              <div
                key={file.id}
                className="image-preview-item"
                onMouseEnter={() => setHoveredFile(file)}
                onMouseLeave={() => setHoveredFile(null)}
              >
                {/* Placeholder for actual image source */}
                <img src={`http://localhost:8080/api/capsules/download/${file.id}`} alt={file.originalFileName} />

                {hoveredFile?.id === file.id && (
                  <div className="hover-actions">
                    <button
                      onClick={() => handleFileDownload(file.id)}
                      className="download-file-btn"
                    >
                      ⬇️
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* --- Action Icon (Bottom Right) --- */}
      <div className="action-buttons">
        {/* Placeholder for File Upload Modal Trigger */}
        <button className="action-btn upload-file-btn">➕</button>
      </div>
    </div>
  );
};