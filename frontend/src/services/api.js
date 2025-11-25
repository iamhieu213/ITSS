// API service for backend communication
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const translateAPI = {
  // Translate text
  translateText: async (text, from = 'auto', to = 'vi', mode = 'translate') => {
    const response = await fetch(`${API_BASE_URL}/translate/text`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, from, to, mode }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Translation failed');
    }
    
    return response.json();
  },

  // Translate image
  translateImage: async (file, from = 'auto', to = 'vi') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('from', from);
    formData.append('to', to);

    const response = await fetch(`${API_BASE_URL}/translate/image`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Image translation failed');
    }
    
    return response.json();
  },

  // Health check
  healthCheck: async () => {
    const response = await fetch(`${API_BASE_URL}/translate/health`);
    return response.json();
  },
};

