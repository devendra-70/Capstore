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