import apiClient from './apiClient';

// --- Capsule Management ---
export const listMyCapsules = () => {
    return apiClient.get('/capsules/list-accesses');
};

export const createCapsule = (title, description) => {
    const params = new URLSearchParams();
    params.append('title', title);
    if (description) {
        params.append('description', description);
    }
    return apiClient.post('/capsules/create', params);
};

export const deleteCapsule = (capsuleId) => {
    return apiClient.delete(`/capsules/${capsuleId}`);
};

// --- Access & Sharing ---
export const getUsersWithAccess = (capsuleId) => {
    return apiClient.get(`/capsules/${capsuleId}/users-with-access`);
};

export const revokeUserAccess = (capsuleId, username) => {
    return apiClient.delete(`/capsules/${capsuleId}/revoke-access/${username}`);
};

export const handleInviteToken = (token) => {
    return apiClient.get(`/capsules/invite/${token}`);
};


// --- File I/O ---
export const getCapsuleFiles = (capsuleId) => {
    return apiClient.get(`/capsules/${capsuleId}/files-metadata`);
};

export const uploadFiles = (capsuleId, files) => {
    const formData = new FormData();
    files.forEach(file => {
        formData.append('file', file);
    });
    return apiClient.post(`/capsules/${capsuleId}/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};

export const deleteFile = (fileId) => {
    return apiClient.delete(`/capsules/delete-image/${fileId}`);
};

// Add these functions to your existing capsuleService.js file

// --- Access & Sharing ---
export const getShareLink = (capsuleId) => {
    return apiClient.get(`/capsules/${capsuleId}/share-link`);
};

export const getPendingRequests = (capsuleId) => {
    return apiClient.get(`/capsules/${capsuleId}/pending-requests`);
};

export const approveRequest = (pendingAccessId) => {
    return apiClient.post(`/capsules/approve/${pendingAccessId}`);
};

// NOTE: Your backend doesn't have a "deny" endpoint.
// A good implementation would be a DELETE request to remove the pending node.
// For now, we'll just code the button and you can add the endpoint later.
export const denyRequest = (pendingAccessId) => {
    // Example of what the backend endpoint could be:
    // return apiClient.delete(`/capsules/deny/${pendingAccessId}`);
    return Promise.reject(new Error("Deny endpoint not implemented in backend."));
};

// --- Capsule Management ---
export const getCapsuleById = (capsuleId) => {
    // We need a way to get a capsule's details, including creatorId.
    // Let's assume an endpoint exists or modify an existing one.
    // For now, we will filter from the main list as a workaround.
    return apiClient.get('/capsules/list-accesses'); // Workaround
};