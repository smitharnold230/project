import axios from 'axios';

const api = axios.create({
    baseURL: '/api', // Use relative path to leverage Vite proxy
});

// Add a request interceptor to include the token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);
export const getMe = () => api.get('/auth/me');
export const updateProfile = (data) => api.put('/auth/profile', data);

export const getRoadmaps = () => api.get('/roadmaps');
export const getRoadmap = (id) => api.get(`/roadmaps/${id}`);
export const createRoadmap = (data) => api.post('/roadmaps', data);
export const updateRoadmap = (id, data) => api.put(`/roadmaps/${id}`, data);
export const deleteRoadmap = (id) => api.delete(`/roadmaps/${id}`);

export const createItem = (data) => api.post('/items', data);
export const updateItem = (id, data) => api.put(`/items/${id}`, data);
export const reorderItems = (items) => api.put('/items/reorder', { items });
export const deleteItem = (id) => api.delete(`/items/${id}`);

// Substages
export const createSubstage = (itemId, data) => api.post(`/items/${itemId}/substages`, data);
export const toggleSubstage = (id, data) => api.put(`/substages/${id}`, data);
export const deleteSubstage = (id) => api.delete(`/substages/${id}`);

export default api;
