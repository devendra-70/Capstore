import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// --- Types ---
interface Capsule { id: number; title: string; description: string; creatorId: number; shareToken: string; }
interface FileMetadata { id: string; originalFileName: string; fileSize: number; uploadedAt: string; contentType: string; }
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
  const [imageUrls, setImageUrls] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);

  // Check if current user is the creator (Relies on accessors list being fetched)
  const isCreator = username === accessors.find(a => a.isCreator)?.username;
  const capsuleId = Number(id);

  // --- SECURE IMAGE FETCHING LOGIC (The Fix for Opaque Response Blocking) ---
  const fetchAndSetImageUrl = useCallback(async (fileId: string) => {
    if (imageUrls[fileId]) return;

    try {
        // Axios request to protected endpoint, fetching data as a binary blob
        const response = await axios.get(
            `http://localhost:8080/api/capsules/download/${fileId}`,
            {
                responseType: 'blob',
                withCredentials: true // Sends the SESSION cookie
            }
        );

        // Create a local, secure Object URL from the fetched binary data
        const imageUrl = URL.createObjectURL(response.data);

        setImageUrls(prev => ({ ...prev, [fileId]: imageUrl }));
    } catch (error) {
        console.error(`Failed to load secure image ${fileId}`, error);
        setImageUrls(prev => ({ ...prev, [fileId]: '/path/to/placeholder-error.png' }));
    }
  }, [imageUrls]);


  // --- Data Fetching Logic (LIVE API INTEGRATION) ---
  const fetchCapsuleData = async () => {
    setLoading(true);
    try {
        // 1. FETCH CAPSULE DETAILS (Assumed endpoint GET /api/capsules/details/{id} for single detail)
        // Since we don't have a GET /api/capsules/{id} endpoint, we call the list and filter:
        const listRes = await axios.get(`http://localhost:8080/api/capsules/list-accesses`);
        const detail = listRes.data.find((c: Capsule) => c.id === capsuleId);

        if (!detail) {
             console.error("Capsule not found in user's access list.");
             navigate('/home');
             return;
        }
        setCapsule(detail);

        // 2. Fetch File List Metadata (Live from MongoDB)
        const filesRes = await axios.get(`http://localhost:8080/api/capsules/${id}/files-metadata`);
        const fileList: FileMetadata[] = filesRes.data;
        setFiles(fileList);

        // 3. Fetch Accessors (Live from Neo4j)
        const accessorsRes = await axios.get(`http://localhost:8080/api/capsules/${id}/users-with-access`);
        const currentAccessors: UserAccess[] = accessorsRes.data.map((u: string) => ({
             username: u,
             isCreator: u === username // Creator is always the user if the initial creation logic worked.
        }));
        setAccessors(currentAccessors);

        // 4. Fetch Pending Requests (Only if current user is the creator)
        if (currentAccessors.find(a => a.username === username)?.isCreator) {
            const pendingRes = await axios.get(`http://localhost:8080/api/capsules/${id}/pending-requests`);
            setPendingRequests(pendingRes.data);
        }

        // Trigger the secure image loader for each file
        fileList.forEach(file => fetchAndSetImageUrl(file.id));

    } catch (error) {
        console.error("Failed to fetch capsule data:", error);
        navigate('/home');
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchCapsuleData();
    }
    // Cleanup Object URLs when the component unmounts
    return () => {
        Object.values(imageUrls).forEach(url => URL.revokeObjectURL(url));
    };
  }, [id, fetchAndSetImageUrl, navigate]); // Added navigate to dependencies

  // --- Handlers (Download and Moderation) ---
  const handleFileDownload = (fileId: string) => {
    window.location.href = `http://localhost:8080/api/capsules/download/${fileId}`;
  };

  const handleBulkDownload = () => {
    window.location.href = `http://localhost:8080/api/capsules/${capsuleId}/download-zip`;
  };

  const handleGrantAccess = (pendingId: number) => { /* ... API call to POST /approve/{pendingId} ... */ };
  const handleRevokeAccess = (targetUsername: string) => { /* ... API call to DELETE /revoke-access/{targetUsername} ... */ };


  if (loading || !capsule) return <div>Loading capsule data...</div>;

  return (
    <div className="capsule-detail-page">
      <header>
        <button onClick={() => navigate('/home')}>← Back to Home</button>
        <h1>{capsule.title}</h1> {/* FIX: Title is now dynamically loaded */}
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
              {/* NOTE: Map through pendingRequests and add approve buttons here */}
            </div>
          )}

          {/* Creator Info/Share Code (Secured by isCreator) */}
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
          <p className="mb-4 text-sm text-gray-600">Description: {capsule.description}</p> {/* Show Description */}
          <div className="upload-grid">
            {files.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).map(file => (
              <div
                key={file.id}
                className="image-preview-item"
                onMouseEnter={() => setHoveredFile(file)}
                onMouseLeave={() => setHoveredFile(null)}
              >
                {/* Image source is the secure Object URL */}
                <img
                    src={imageUrls[file.id] || '/path/to/loading.gif'}
                    alt={file.originalFileName}
                    onError={(e) => { e.currentTarget.src = '/path/to/error.png'; }}
                />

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
            {files.length === 0 && <p>No images have been uploaded to this capsule yet.</p>}
          </div>
        </div>
      </main>

      {/* --- Action Icon (Bottom Right) --- */}
      <div className="action-buttons">
        <button className="action-btn upload-file-btn">➕</button>
      </div>
    </div>
  );
};