import axios from 'axios';

// Create an Axios instance
const apiClient = axios.create({
    baseURL: '/api' // This uses the proxy we set up in vite.config.js
});

// Interceptor to add the JWT to every outgoing request
apiClient.interceptors.request.use(
    (config) => {
        // Get the token from sessionStorage
        const token = sessionStorage.getItem('accessToken');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default apiClient;