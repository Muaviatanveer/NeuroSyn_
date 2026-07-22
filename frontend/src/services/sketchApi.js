import axios from 'axios';
const API_URL = 'http://localhost:8000/api'; // Your backend URL

/**
 * Uploads a sketch image and gets the generated code.
 * @param {File} file - The image file to upload.
 * @returns {Promise<object>} - The generated code { html, css, js }.
 */
export const uploadSketch = async (file) => {
    const formData = new FormData();
    formData.append('sketchImage', file);

    try {
        const response = await axios.post(`${API_URL}/sketch-to-code`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        // Axios wraps the error, so we extract the relevant message
        const errorMessage = error.response?.data?.error || error.message || 'An unknown error occurred.';
        throw new Error(errorMessage);
    }
};