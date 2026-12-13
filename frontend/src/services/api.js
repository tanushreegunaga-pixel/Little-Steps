const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, { method = 'GET', body = null, token = null } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || data.error || 'Request failed');
    err.status = response.status;
    err.details = data.details || null;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  health: () => request('/health'),
  getAnnouncements: () => request('/announcements'),
  getSiteContent: () => request('/site-content'),
  listOpportunities: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) qs.set(k, String(v));
    });
    return request(`/opportunities?${qs.toString()}`);
  },
  getSuggestions: (q) => request(`/opportunities/suggestions?q=${encodeURIComponent(q)}`),
  getOpportunity: (type, id) => request(`/opportunities/${encodeURIComponent(type)}/${encodeURIComponent(id)}`),
  checkEligibility: (payload, token = null) =>
    request('/eligibility/check', { method: 'POST', body: payload, token }),

  // Parent Profile & Dashboard
  getMyProfile: (token) => request('/parents/me', { token }),
  updateMyProfile: (payload, token) => request('/parents/me', { method: 'PUT', body: payload, token }),
  deleteMyAccount: (token) => request('/parents/me', { method: 'DELETE', token }),
  getDashboard: (token) => request('/parents/me/dashboard', { token }),

  // Child Profiles
  getChildren: (token) => request('/children', { token }),
  createChild: (payload, token) => request('/children', { method: 'POST', body: payload, token }),
  updateChild: (id, payload, token) => request(`/children/${id}`, { method: 'PUT', body: payload, token }),
  deleteChild: (id, token) => request(`/children/${id}`, { method: 'DELETE', token }),

  // Saved
  getSaved: (token) => request('/saved', { token }),
  saveOpportunity: (payload, token) => request('/saved', { method: 'POST', body: payload, token }),
  removeSaved: (id, token) => request(`/saved/${id}`, { method: 'DELETE', token }),

  // Application Tracker
  getApplications: (token) => request('/applications', { token }),
  createApplication: (payload, token) => request('/applications', { method: 'POST', body: payload, token }),
  updateApplication: (id, payload, token) =>
    request(`/applications/${id}`, { method: 'PUT', body: payload, token }),
  deleteApplication: (id, token) => request(`/applications/${id}`, { method: 'DELETE', token }),
  getApplicationHistory: (id, token) => request(`/applications/${id}/history`, { token }),

  // Document Checklists
  getChecklists: (token) => request('/checklists', { token }),
  getChecklist: (type, id, childId, token) =>
    request(`/checklists/${type}/${id}?childId=${encodeURIComponent(childId || 'general')}`, { token }),
  saveChecklist: (type, id, payload, token) =>
    request(`/checklists/${type}/${id}`, { method: 'PUT', body: payload, token }),

  // Notifications
  getNotifications: (token) => request('/notifications', { token }),
  markNotificationRead: (id, token) => request(`/notifications/${id}/read`, { method: 'PATCH', token }),
  markAllNotificationsRead: (token) => request('/notifications/read-all', { method: 'PATCH', token }),

  // Admin
  adminGetStats: (token) => request('/admin/stats', { token }),
  adminListOpportunities: (params, token) => {
    const qs = new URLSearchParams(params || {});
    return request(`/admin/opportunities?${qs.toString()}`, { token });
  },
  adminCreateOpportunity: (payload, token) =>
    request('/admin/opportunities', { method: 'POST', body: payload, token }),
  adminUpdateOpportunity: (type, id, payload, token) =>
    request(`/admin/opportunities/${type}/${id}`, { method: 'PUT', body: payload, token }),
  adminUpdateVerification: (type, id, payload, token) =>
    request(`/admin/opportunities/${type}/${id}/verification`, {
      method: 'PATCH',
      body: payload,
      token,
    }),
  adminDeleteOpportunity: (type, id, token) =>
    request(`/admin/opportunities/${type}/${id}`, { method: 'DELETE', token }),
  adminGetAnnouncements: (token) => request('/admin/announcements', { token }),
  adminCreateAnnouncement: (payload, token) =>
    request('/admin/announcements', { method: 'POST', body: payload, token }),
  adminDeleteAnnouncement: (id, token) =>
    request(`/admin/announcements/${id}`, { method: 'DELETE', token }),
  adminUpdateSiteContent: (payload, token) =>
    request('/admin/site-content', { method: 'PUT', body: payload, token }),
  adminGetAuditLogs: (token) => request('/admin/audit-logs', { token }),
};
