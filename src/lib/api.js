'use client';

export const getApiBase = () => {
  if (typeof window !== 'undefined') {
    // In browser, connect directly to FastAPI to prevent Node.js proxy socket hangup on multipart file streams
    return process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
  }
  return '/api';
};

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('resumo_token');
}

export function setToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('resumo_token', token);
  } else {
    localStorage.removeItem('resumo_token');
  }
}

export function clearToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('resumo_token');
}

// ─── Admin Dedicated Session Management ─────────────────────────────────────
export function getAdminToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('resumo_admin_token') || localStorage.getItem('resumo_token');
}

export function setAdminToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('resumo_admin_token', token);
  } else {
    localStorage.removeItem('resumo_admin_token');
  }
}

export function clearAdminToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('resumo_admin_token');
}

export async function fetchAdminApi(endpoint, options = {}) {
  const token = getAdminToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const apiBase = getApiBase();
  let res;
  try {
    res = await fetch(`${apiBase}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if (apiBase !== '/api') {
      res = await fetch(`/api${endpoint}`, {
        ...options,
        headers,
      });
    } else {
      throw err;
    }
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errorMsg = data?.detail || data?.error || res.statusText || 'An unexpected error occurred';
    throw new Error(errorMsg);
  }

  return data;
}

export async function fetchApi(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const apiBase = getApiBase();
  let res;
  try {
    res = await fetch(`${apiBase}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (err) {
    // If direct call fails, try via Next.js proxy
    if (apiBase !== '/api') {
      res = await fetch(`/api${endpoint}`, {
        ...options,
        headers,
      });
    } else {
      throw err;
    }
  }

  if (res.status === 401 && typeof window !== 'undefined') {
    clearToken();
    if (window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/builder')) {
      window.location.href = '/login';
    }
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const errorMsg = data?.detail || data?.error || res.statusText || 'An unexpected error occurred';
    throw new Error(errorMsg);
  }

  return data;
}

// ─── Auth API ────────────────────────────────────────────────────────────────
export const authApi = {
  // Anti-spam registration email verification
  async requestRegisterOTP(email) {
    return fetchApi('/auth/request-register-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async verifyRegisterOTP(email, otp) {
    return fetchApi('/auth/verify-register-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  },

  async register(params) {
    const payload = typeof params === 'object' && params !== null ? params : {};
    const data = await fetchApi('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data?.access_token) {
      setToken(data.access_token);
    }
    return data;
  },

  // Passwordless login with OTP
  async requestLoginOTP(email) {
    return fetchApi('/auth/request-login-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async verifyLoginOTP(email, otp) {
    const data = await fetchApi('/auth/verify-login-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
    if (data?.access_token) {
      setToken(data.access_token);
    }
    return data;
  },

  async login({ email, password }) {
    const data = await fetchApi('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data?.access_token) {
      setToken(data.access_token);
    }
    return data;
  },

  async getMe() {
    return fetchApi('/auth/me');
  },

  async updatePreferences({ allowBoldText }) {
    const payload = {};
    if (allowBoldText !== undefined) payload.allow_bold_text = allowBoldText;
    return fetchApi('/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    clearToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  },

  // Forgot password flow (unauthenticated)
  async requestPasswordReset(email) {
    return fetchApi('/auth/request-password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async verifyResetOTP(email, otp) {
    return fetchApi('/auth/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  },

  async resetPassword(reset_token, new_password) {
    return fetchApi('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ reset_token, new_password }),
    });
  },

  // Profile password reset flow (authenticated)
  async profileRequestResetOTP() {
    return fetchApi('/auth/profile/request-reset-otp', {
      method: 'POST',
    });
  },

  async profileVerifyResetOTP(otp) {
    return fetchApi('/auth/profile/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ otp }),
    });
  },

  async profileResetPassword(reset_token, new_password) {
    return fetchApi('/auth/profile/reset-password', {
      method: 'POST',
      body: JSON.stringify({ reset_token, new_password }),
    });
  },
};

// ─── Resumes API ─────────────────────────────────────────────────────────────
export const resumesApi = {
  async list() {
    return fetchApi('/resumes');
  },

  async get(id) {
    return fetchApi(`/resumes/${id}`);
  },

  async create(payload) {
    return fetchApi('/resumes', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name || 'Untitled Resume',
        header_json: payload.headerJson || payload.header_json || {},
        settings_json: payload.settingsJson || payload.settings_json || {},
        sections_json: payload.sectionsJson || payload.sections_json || [],
      }),
    });
  },

  async update(id, payload) {
    return fetchApi(`/resumes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: payload.name,
        header_json: payload.headerJson || payload.header_json,
        settings_json: payload.settingsJson || payload.settings_json,
        sections_json: payload.sectionsJson || payload.sections_json,
      }),
    });
  },

  async delete(id) {
    return fetchApi(`/resumes/${id}`, {
      method: 'DELETE',
    });
  },

  async parsePdf({ file, createResume = false, resumeName = '', targetResumeId = null }) {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    if (createResume) formData.append('create_resume', 'true');
    if (resumeName) formData.append('resume_name', resumeName);
    if (targetResumeId) formData.append('target_resume_id', String(targetResumeId));

    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const apiBase = getApiBase();
    let res;
    try {
      res = await fetch(`${apiBase}/resumes/parse-pdf`, {
        method: 'POST',
        headers,
        body: formData,
      });
    } catch (err) {
      if (apiBase !== '/api') {
        res = await fetch('/api/resumes/parse-pdf', {
          method: 'POST',
          headers,
          body: formData,
        });
      } else {
        throw err;
      }
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.detail || data?.error || 'Failed to parse resume PDF');
    }
    return data;
  },

  async analyzeJobDescription({ resumeId, jobDescription, currentResumeOverride = null, appliedBulletIds = [], templateKey = null, forceRefresh = false, clientSignature = null }) {
    return fetchApi('/resumes/analyze-jd', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId || null,
        job_description: jobDescription,
        current_resume_override: currentResumeOverride,
        applied_bullet_ids: appliedBulletIds,
        include_all_user_resumes: false,
        template_key: templateKey || null,
        force_refresh: Boolean(forceRefresh),
        client_signature: clientSignature || null,
      }),
    });
  },

  async analyzeStandaloneAts({ resumeId, currentResumeOverride = null, appliedBulletIds = [], templateKey = null, forceRefresh = false, clientSignature = null }) {
    return fetchApi('/resumes/analyze-ats', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId || null,
        current_resume_override: currentResumeOverride,
        applied_bullet_ids: appliedBulletIds,
        template_key: templateKey || null,
        force_refresh: Boolean(forceRefresh),
        client_signature: clientSignature || null,
      }),
    });
  },

  async inlineEdit({ text, instruction, mode = 'plain_text', sectionTitle = '', resumeId = null }) {
    return fetchApi('/resumes/inline-edit', {
      method: 'POST',
      body: JSON.stringify({
        text,
        instruction,
        mode,
        section_title: sectionTitle || '',
        resume_id: resumeId || null,
      }),
    });
  },

  async inlineEditObject({ item, sectionType = 'experience', instruction, sectionTitle = '', resumeId = null }) {
    return fetchApi('/resumes/inline-edit-object', {
      method: 'POST',
      body: JSON.stringify({
        item,
        section_type: sectionType,
        instruction,
        section_title: sectionTitle || '',
        resume_id: resumeId || null,
      }),
    });
  },

  async refineWiserProposal({ resumeId, proposal, answers, jobDescription = null, currentResumeOverride = null }) {
    return fetchApi('/resumes/wiser-refine', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId || null,
        proposal,
        answers: answers || {},
        job_description: jobDescription || null,
        current_resume_override: currentResumeOverride,
      }),
    });
  },

  async setPrimary(resumeId) {
    if (!resumeId) {
      throw new Error('Valid resume ID is required');
    }
    const cleanId = parseInt(resumeId, 10);
    if (isNaN(cleanId)) {
      throw new Error(`Invalid resume ID: ${resumeId}`);
    }
    return fetchApi(`/resumes/${cleanId}/set-primary`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async cloneResume(resumeId, { newName, targetJobTitle, targetCompany, targetJobDescription, targetAtsScore, applyToExisting, jdAnalysisJson } = {}) {
    return fetchApi(`/resumes/${resumeId}/clone`, {
      method: 'POST',
      body: JSON.stringify({
        new_name: newName || null,
        target_job_title: targetJobTitle || null,
        target_company: targetCompany || null,
        target_job_description: targetJobDescription || null,
        target_ats_score: targetAtsScore || null,
        apply_to_existing: Boolean(applyToExisting),
        jd_analysis_json: jdAnalysisJson || {},
      }),
    });
  },

  async getUsageStats(params = {}) {
    const query = new URLSearchParams();
    if (params.period) query.set('period', params.period);
    if (params.startDate) query.set('start_date', params.startDate);
    if (params.endDate) query.set('end_date', params.endDate);
    const queryString = query.toString();
    return fetchApi(`/resumes/usage-stats${queryString ? `?${queryString}` : ''}`);
  },

  async updateJobTarget(resumeId, { targetJobTitle, targetCompany, targetJobDescription, targetAtsScore }) {
    return fetchApi(`/resumes/${resumeId}`, {
      method: 'PUT',
      body: JSON.stringify({
        target_job_title: targetJobTitle,
        target_company: targetCompany,
        target_job_description: targetJobDescription,
        target_ats_score: targetAtsScore,
      }),
    });
  },
};

// ─── Templates API ────────────────────────────────────────────────────────────
export const templatesApi = {
  async list() {
    return fetchApi('/templates');
  },

  async getSystemTemplates() {
    return fetchApi('/templates/system');
  },

  async save({ name, description, settingsJson, headerStyleJson, sectionDefaultsJson }) {
    return fetchApi('/templates', {
      method: 'POST',
      body: JSON.stringify({
        name,
        description: description || null,
        settings_json: settingsJson || {},
        header_style_json: headerStyleJson || {},
        section_defaults_json: sectionDefaultsJson || {},
      }),
    });
  },

  async delete(templateId) {
    return fetchApi(`/templates/${templateId}`, { method: 'DELETE' });
  },
};

// ─── Exports API ─────────────────────────────────────────────────────────────
export function formatDownloadFilename(resumeName, fileType = 'pdf', fallback = 'resume.pdf') {
  const ext = String(fileType || 'pdf').trim().toLowerCase().replace(/^\./, '') || 'pdf';
  let raw = String(resumeName || '').trim();
  if (!raw && fallback) {
    raw = String(fallback).replace(/\.[^.]+$/, '');
  }
  let cleaned = raw
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[ .]+|[ .]+$/g, '');
  if (cleaned.toLowerCase().endsWith(`.${ext}`)) {
    cleaned = cleaned.slice(0, -(ext.length + 1)).replace(/^[ .]+|[ .]+$/g, '');
  }
  if (!cleaned) cleaned = 'Resume';
  return `${cleaned.slice(0, 120).trim()}.${ext}`;
}

export const exportsApi = {
  async list() {
    return fetchApi('/exports');
  },

  async exportPdf({ resumeId, name, html }) {
    return fetchApi('/exports/pdf', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId,
        name,
        html,
      }),
    });
  },

  async exportImage({ resumeId, name, html }) {
    return fetchApi('/exports/image', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId,
        name,
        html,
      }),
    });
  },

  async exportHtml({ resumeId, name, html }) {
    return fetchApi('/exports/html', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId,
        name,
        html,
      }),
    });
  },

  getDownloadUrl(exportId) {
    const token = getToken();
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${getApiBase()}/exports/download/${exportId}${query}`;
  },

  async downloadFile(exportId, defaultFilename = 'resume.pdf') {
    const token = getToken();
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(this.getDownloadUrl(exportId), {
      headers,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.detail || data?.error || 'Failed to download file');
    }

    let resolvedFilename = defaultFilename;
    const cd = res.headers.get('content-disposition');
    if (cd) {
      const utf8Match = cd.match(/filename\*=UTF-8''([^;]+)/i);
      const basicMatch = cd.match(/filename="([^"]+)"/i) || cd.match(/filename=([^;]+)/i);
      if (utf8Match?.[1]) {
        try { resolvedFilename = decodeURIComponent(utf8Match[1].trim()); } catch {}
      } else if (basicMatch?.[1]) {
        resolvedFilename = basicMatch[1].trim().replace(/^["']|["']$/g, '');
      }
    }

    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = resolvedFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  },

  async delete(exportId) {
    return fetchApi(`/exports/${exportId}`, {
      method: 'DELETE',
    });
  },
};

// ─── Payment & Subscription API ──────────────────────────────────────────────
export const paymentsApi = {
  async getConfig() {
    return fetchApi('/payments/config');
  },

  async getPublicPlans() {
    return fetchApi('/payments/public-plans');
  },

  async getPlans() {
    return fetchApi('/payments/plans');
  },

  async getStatus() {
    return fetchApi('/payments/status');
  },

  async getHistory() {
    return fetchApi('/payments/history');
  },

  async createOrder(planType) {
    return fetchApi('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan_type: planType }),
    });
  },

  async verifyPayment({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
    return fetchApi('/payments/verify', {
      method: 'POST',
      body: JSON.stringify({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      }),
    });
  },
};

// ─── Admin API ───────────────────────────────────────────────────────────────
export const adminApi = {
  async login(usernameOrEmail, password) {
    const res = await fetchApi('/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username_or_email: usernameOrEmail,
        password,
      }),
    });
    if (res?.access_token) {
      setAdminToken(res.access_token);
    }
    return res;
  },

  async getMe() {
    return fetchAdminApi('/admin/me');
  },

  logout() {
    clearAdminToken();
  },

  async listUsers(params = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.plan) query.set('plan', params.plan);
    if (params.role) query.set('role', params.role);
    if (params.sortBy) query.set('sort_by', params.sortBy);
    if (params.sortOrder) query.set('sort_order', params.sortOrder);
    if (params.skip !== undefined) query.set('skip', params.skip);
    if (params.limit !== undefined) query.set('limit', params.limit);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchAdminApi(`/admin/users${qs}`);
  },

  async getUserDetail(userId) {
    return fetchAdminApi(`/admin/users/${userId}`);
  },

  async createUser(payload) {
    return fetchAdminApi('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateUser(userId, payload) {
    return fetchAdminApi(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteUser(userId) {
    return fetchAdminApi(`/admin/users/${userId}`, {
      method: 'DELETE',
    });
  },

  async getFinances() {
    return fetchAdminApi('/admin/finances');
  },

  async getOrders(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.plan_type && params.plan_type !== 'all') query.set('plan_type', params.plan_type);
    if (params.search) query.set('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchAdminApi(`/admin/orders${qs}`);
  },

  async getOrderDetail(orderId) {
    return fetchAdminApi(`/admin/orders/${orderId}`);
  },

  async getSubscriptions(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.plan_type && params.plan_type !== 'all') query.set('plan_type', params.plan_type);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchAdminApi(`/admin/subscriptions${qs}`);
  },

  async updateSubscription(userId, payload) {
    return fetchAdminApi(`/admin/subscriptions/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getAIUsageLogs(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', params.page);
    if (params.limit) query.set('limit', params.limit);
    if (params.action_type && params.action_type !== 'all') query.set('action_type', params.action_type);
    if (params.user_id) query.set('user_id', params.user_id);
    if (params.search) query.set('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchAdminApi(`/admin/ai-usage${qs}`);
  },

  async getAIUsageStats() {
    return fetchAdminApi('/admin/ai-usage/stats');
  },

  async getInsights() {
    return fetchAdminApi('/admin/insights');
  },

  async updateSelfSecurity(payload) {
    return fetchAdminApi('/admin/me/security', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async listTemplates() {
    return fetchAdminApi('/admin/templates');
  },

  async createTemplate(payload) {
    return fetchAdminApi('/admin/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateTemplate(templateId, payload) {
    return fetchAdminApi(`/admin/templates/${templateId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteTemplate(templateId) {
    return fetchAdminApi(`/admin/templates/${templateId}`, {
      method: 'DELETE',
    });
  },

  async listTiers() {
    return fetchAdminApi('/admin/tiers');
  },

  async updateTier(tierKey, payload) {
    return fetchAdminApi(`/admin/tiers/${tierKey}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async createTier(payload) {
    return fetchAdminApi('/admin/tiers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteTier(tierKey) {
    return fetchAdminApi(`/admin/tiers/${tierKey}`, {
      method: 'DELETE',
    });
  },

  async syncDefaultTiers() {
    return fetchAdminApi('/admin/tiers/sync-defaults', {
      method: 'POST',
    });
  },

  async applyPilotAll(archiveOthers = true) {
    return fetchAdminApi(`/admin/apply-pilot-all?archive_others=${archiveOthers}`, {
      method: 'POST',
    });
  },

  async bulkUpdatePlan(userIds, planType) {
    return fetchAdminApi('/admin/users/bulk-plan', {
      method: 'POST',
      body: JSON.stringify({
        user_ids: userIds,
        plan_type: planType,
      }),
    });
  },

  async getFeedbacks(params = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', params.page);
    if (params.page_size) query.set('page_size', params.page_size);
    if (params.sort_by) query.set('sort_by', params.sort_by);
    if (params.sort_order) query.set('sort_order', params.sort_order);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchAdminApi(`/admin/feedback${qs}`);
  },

  async getFeedbackStats() {
    return fetchAdminApi('/admin/feedback/stats');
  },

  async updateFeedback(feedbackId, payload) {
    return fetchAdminApi(`/admin/feedback/${feedbackId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteFeedback(feedbackId) {
    return fetchAdminApi(`/admin/feedback/${feedbackId}`, {
      method: 'DELETE',
    });
  },

  // ── Custom Section Schemas / Section Maker ──
  async getSectionSchemas() {
    return fetchAdminApi('/admin/section-schemas');
  },

  async createSectionSchema(payload) {
    return fetchAdminApi('/admin/section-schemas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSectionSchema(schemaId, payload) {
    return fetchAdminApi(`/admin/section-schemas/${schemaId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteSectionSchema(schemaId) {
    return fetchAdminApi(`/admin/section-schemas/${schemaId}`, {
      method: 'DELETE',
    });
  },
};

// ─── Feedback API (In-House Feedback System) ───────────────────────────────
export const feedbackApi = {
  async submit(payload) {
    return fetchApi('/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyFeedback() {
    return fetchApi('/feedback/my');
  },
};

// ─── Blog API (Public & Admin) ──────────────────────────────────────────────
export const blogsApi = {
  // Public
  async list({ page = 1, limit = 9, tag = null, q = null } = {}) {
    const params = new URLSearchParams();
    if (page) params.set('page', page);
    if (limit) params.set('limit', limit);
    if (tag) params.set('tag', tag);
    if (q) params.set('q', q);
    return fetchApi(`/blogs?${params.toString()}`);
  },

  async getBySlug(slug) {
    return fetchApi(`/blogs/${slug}`);
  },

  async getPopularTags() {
    return fetchApi('/blogs/tags/popular');
  },

  // Admin
  async adminList({ page = 1, limit = 20, q = null, status_filter = null } = {}) {
    const params = new URLSearchParams();
    if (page) params.set('page', page);
    if (limit) params.set('limit', limit);
    if (q) params.set('q', q);
    if (status_filter) params.set('status_filter', status_filter);
    return fetchAdminApi(`/blogs/admin/all?${params.toString()}`);
  },

  async adminGet(id) {
    return fetchAdminApi(`/blogs/admin/${id}`);
  },

  async adminCreate(payload) {
    return fetchAdminApi('/blogs/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async adminUpdate(id, payload) {
    return fetchAdminApi(`/blogs/admin/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async adminTogglePublish(id) {
    return fetchAdminApi(`/blogs/admin/${id}/toggle-publish`, {
      method: 'POST',
    });
  },

  async adminDelete(id) {
    return fetchAdminApi(`/blogs/admin/${id}`, {
      method: 'DELETE',
    });
  },
};


