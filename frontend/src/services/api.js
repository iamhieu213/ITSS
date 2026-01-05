// API service for backend communication
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

// ---------- Auth ----------
export const authAPI = {
  register: async ({ name, email, password, confirmPassword }) => {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, confirmPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Register failed');
    return data;
  },
  login: async ({ email, password }) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    return data;
  },
  logout: async (token) => {
    const res = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Logout failed');
    return data;
  },
  sendOtp: async (email) => {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Send OTP failed');
    return data;
  },
  verifyOtp: async (email, otp) => {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Verify OTP failed');
    return data;
  },
  resetPassword: async (token, newPassword) => {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Reset password failed');
    return data;
  },
  googleLogin: async (idToken) => {
    const res = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Google login failed');
    return data;
  },
};

// ---------- Translation ----------
export const translateAPI = {
  // Translate text
  translateText: async (
    text,
    from = 'auto',
    to = 'vi',
    mode = 'translate',
    provider = 'gemini',
    saveHistory = true
  ) => {
    const token = localStorage.getItem('accessToken');
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/translate/text`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text, from, to, mode, provider, saveHistory }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Translation failed');
    }
    
    return response.json();
  },

  // Translate image
  translateImage: async (file, from = 'auto', to = 'vi', provider = 'gemini') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('from', from);
    formData.append('to', to);
    formData.append('provider', provider);

    const token = localStorage.getItem('accessToken');
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/translate/image`, {
      method: 'POST',
      headers,
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Image translation failed');
    }
    
    return response.json();
  },

  // Translate text file (plain / json)
  translateFile: async (file, from = 'auto', to = 'vi', mode = 'translate', provider = 'gemini') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('from', from);
    formData.append('to', to);
    formData.append('mode', mode);
    formData.append('provider', provider);

    const token = localStorage.getItem('accessToken');
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/translate/file`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'File translation failed');
    }

    return response.json();
  },

  // Health check
  healthCheck: async () => {
    const response = await fetch(`${API_BASE_URL}/translate/health`);
    return response.json();
  },
};

// ---------- Translation history CRUD (requires token) ----------
export const translationHistoryAPI = {
  list: async (token, { limit = 50, offset = 0 } = {}) => {
    const res = await fetch(
      `${API_BASE_URL}/translate/translations?limit=${limit}&offset=${offset}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Fetch translations failed');
    return data;
  },
  create: async (token, payload) => {
    const res = await fetch(`${API_BASE_URL}/translate/translations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Create translation failed');
    return data;
  },
  update: async (token, id, payload) => {
    const res = await fetch(`${API_BASE_URL}/translate/translations/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Update translation failed');
    return data;
  },
  remove: async (token, id) => {
    const res = await fetch(`${API_BASE_URL}/translate/translations/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Delete translation failed');
    return data;
  },
  removeMultiple: async (token, ids) => {
    const res = await fetch(`${API_BASE_URL}/translate/translations/delete-multiple`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ids }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Delete multiple translations failed');
    return data;
  },
};

