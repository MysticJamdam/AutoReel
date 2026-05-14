const API_BASE = '/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('auth_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || 'Request failed');
  }
  return response.json();
};

export const authAPI = {
  async login(email, password) {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await handleResponse(response);
    localStorage.setItem('user_info', JSON.stringify(data.user));
    return data;
  },

  async signup(email, password, name) {
    const response = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    });
    const data = await handleResponse(response);
    localStorage.setItem('user_info', JSON.stringify(data.user));
    return data;
  },

  async getMe(token) {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return handleResponse(response);
  }
};

export const socialAPI = {
  async getInstagramStatus() {
    const response = await fetch(`${API_BASE}/social/instagram/status`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async saveInstagramCredentials(clientId, clientSecret) {
    const response = await fetch(`${API_BASE}/social/instagram/credentials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ clientId, clientSecret })
    });
    return handleResponse(response);
  },

  async hasCredentials() {
    const response = await fetch(`${API_BASE}/social/instagram/has-credentials`, {
      headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return data.hasCredentials;
  },

  async getInstagramConnectURL() {
    const response = await fetch(`${API_BASE}/social/instagram/connect`, {
      headers: getAuthHeaders()
    });
    const data = await handleResponse(response);
    return data.url;
  },

  async disconnectInstagram() {
    const response = await fetch(`${API_BASE}/social/instagram/disconnect`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  }
};

export const uploadAPI = {
  async upload(files) {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));

    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData
    });
    return handleResponse(response);
  }
};

export const reelAPI = {
  async generateReel(uploadIds, style, customPrompt) {
    const response = await fetch(`${API_BASE}/reels/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ uploadIds, style, customPrompt })
    });
    return handleResponse(response);
  },

  async getReelStatus(reelId) {
    const response = await fetch(`${API_BASE}/reels/${reelId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async getUserReels() {
    const response = await fetch(`${API_BASE}/reels`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async publish(reelId, platform, scheduledAt, caption) {
    const response = await fetch(`${API_BASE}/reels/publish`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ reelId, platform, scheduledAt, caption })
    });
    return handleResponse(response);
  },

  async checkFfmpegStatus() {
    try {
      const response = await fetch(`${API_BASE}/reels/ffmpeg-status`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    } catch {
      return { available: false };
    }
  },

  async applyTextOverlay(reelId, overlays) {
    const response = await fetch(`${API_BASE}/reels/${reelId}/text-overlay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ overlays })
    });
    return handleResponse(response);
  },

  async uploadVideo(file) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/reels/upload-video`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData
    });
    return handleResponse(response);
  }
};
