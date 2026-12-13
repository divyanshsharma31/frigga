const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'triagedesk_token';

export class ApiClientError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function clearStoredToken() {
  setStoredToken('');
}

async function request(path, options = {}) {
  const { body, headers, skipAuth = false, ...rest } = options;
  const token = skipAuth ? '' : getStoredToken();

  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...rest,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed with status ${response.status}`;
    const details = payload?.error?.details || null;
    throw new ApiClientError(message, response.status, details);
  }

  return payload;
}

export function fetchHealth() {
  return request('/health', { skipAuth: true });
}

export function registerUser(payload) {
  return request('/auth/register', { method: 'POST', body: payload, skipAuth: true });
}

export function loginUser(payload) {
  return request('/auth/login', { method: 'POST', body: payload, skipAuth: true });
}

export function fetchCurrentUser() {
  return request('/auth/me');
}

export function fetchAssignableUsers() {
  return request('/auth/assignable');
}

export function fetchStats() {
  return request('/issues/stats');
}

export function fetchIssues(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      searchParams.set(key, String(value));
    }
  }
  const query = searchParams.toString();
  return request(`/issues${query ? `?${query}` : ''}`);
}

export function fetchIssueById(id) {
  return request(`/issues/${id}`);
}

export function createIssue(payload) {
  return request('/issues', { method: 'POST', body: payload });
}

export function updateIssue(id, payload) {
  return request(`/issues/${id}`, { method: 'PATCH', body: payload });
}

export function deleteIssue(id) {
  return request(`/issues/${id}`, { method: 'DELETE' });
}

export function addIssueComment(id, payload) {
  return request(`/issues/${id}/comments`, { method: 'POST', body: payload });
}

export function deleteIssueComment(id, commentId) {
  return request(`/issues/${id}/comments/${commentId}`, { method: 'DELETE' });
}
