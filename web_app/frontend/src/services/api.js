import axios from 'axios';

// Get API base URL from environment variable, fallback to empty string (relative URL for local Nginx/Vite proxy)
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '')
    : '';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 60000, // 60 seconds timeout for ML model inference
});

/**
 * Send image to backend for cataract analysis
 */
export async function predictEyeScan(imageFile) {
    const formData = new FormData();
    formData.append('file', imageFile);

    const response = await apiClient.post('/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
}

/**
 * Request PDF clinical report generation from backend
 */
export async function generatePdfReport(resultData) {
    const response = await apiClient.post('/report', resultData, {
        responseType: 'blob',
    });
    return response.data;
}
