// In a real app, this would come from an environment variable like process.env.REACT_APP_API_URL
const API_URL = 'http://localhost:5000/api';

const getAuthToken = (): string | null => {
    return localStorage.getItem('authToken');
};

const handleResponse = async (response: Response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
        console.error('API Error:', error);
        throw new Error(error.message || 'Network response was not ok');
    }
    return response.json();
};

const api = {
    get: async (endpoint: string) => {
        const token = getAuthToken();
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        return handleResponse(response);
    },

    post: async (endpoint: string, body: any) => {
        const token = getAuthToken();
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(body)
        });
        return handleResponse(response);
    },

    put: async (endpoint: string, body: any) => {
        const token = getAuthToken();
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(body)
        });
        return handleResponse(response);
    },

    delete: async (endpoint: string) => {
        const token = getAuthToken();
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        // DELETE might not return a body, so we handle that case
        if (!response.ok) {
             const error = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
             console.error('API Error:', error);
             throw new Error(error.message || 'Network response was not ok');
        }
        return response.status === 204 ? null : response.json();
    }
};

export default api;
