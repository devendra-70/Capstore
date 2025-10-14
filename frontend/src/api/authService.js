import apiClient from './apiClient';

export const login = (username, password) => {
    return apiClient.post('/auth/login', { username, password });
};

export const signup = (username, password) => {
    // Note: The backend expects query params, so we format it this way
    return apiClient.post(`/auth/signup?username=${username}&password=${password}`);
};

export const getMyId = () => {
    return apiClient.get('/auth/me');
};