async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'request_failed')
    err.status = res.status
    err.code = data.error
    throw err
  }
  return data
}

const q = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
  return s ? `?${s}` : ''
}
const id = encodeURIComponent

export const api = {
  // Public
  stories: (filters = {}) => request(`/api/stories${q(filters)}`),
  story: (ref) => request(`/api/stories/${id(ref)}`),
  submitStory: (story) => request('/api/stories', { method: 'POST', body: story }),
  storyStatus: (code) => request('/api/stories/status', { method: 'POST', body: { code } }),
  createStoryRecovery: (code, lang, replace) => request('/api/stories/recovery-phrase', { method: 'POST', body: { code, lang, replace } }),
  disableStoryRecovery: (code) => request('/api/stories/recovery-phrase', { method: 'DELETE', body: { code } }),
  recoverStoryCode: (phrase) => request('/api/stories/recover', { method: 'POST', body: { phrase } }),
  activateStoryCode: (phrase, code) => request('/api/stories/recover/activate', { method: 'POST', body: { phrase, code } }),
  updateStory: (code, story) => request('/api/stories/update', { method: 'POST', body: { ...story, code } }),
  withdrawStory: (code) => request('/api/stories/withdraw', { method: 'POST', body: { code } }),
  report: (type, ref, reason) => request('/api/reports', { method: 'POST', body: { type, ref, reason } }),
  contributions: (filters = {}) => request(`/api/contributions${q(filters)}`),
  contribution: (ref) => request(`/api/contributions/${id(ref)}`),
  experts: () => request('/api/experts'),
  partnerDirectory: () => request('/api/partners/directory'),
  expert: (ref) => request(`/api/experts/${id(ref)}`),

  // Private messages, her side. The code travels in the body, never in a URL.
  messagesStatus: () => request('/api/messages/status'),
  messageRecipients: () => request('/api/messages/recipients'),
  startConversation: (data) => request('/api/messages', { method: 'POST', body: data }),
  openConversation: (code) => request('/api/messages/open', { method: 'POST', body: { code } }),
  sendMessage: (code, text) => request('/api/messages/send', { method: 'POST', body: { code, text } }),
  deleteConversation: (code) => request('/api/messages/delete', { method: 'POST', body: { code } }),

  // Accounts
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: credentials }),
  logout: (token) => request('/api/auth/logout', { method: 'POST', token }),
  me: (token) => request('/api/auth/me', { token }),
  register: (data) => request('/api/experts/register', { method: 'POST', body: data }),

  // Expert space
  proMe: (token) => request('/api/pro/me', { token }),
  proProfile: (token, profile) => request('/api/pro/profile', { method: 'PUT', token, body: profile }),
  proContributions: (token) => request('/api/pro/contributions', { token }),
  proCreate: (token, data) => request('/api/pro/contributions', { method: 'POST', token, body: data }),
  proUpdate: (token, ref, data) => request(`/api/pro/contributions/${id(ref)}`, { method: 'PUT', token, body: data }),
  proWithdraw: (token, ref) => request(`/api/pro/contributions/${id(ref)}/withdraw`, { method: 'POST', token }),
  proInbox: (token) => request('/api/pro/messages', { token }),
  proConversation: (token, cid) => request(`/api/pro/messages/${id(cid)}`, { token }),
  proAct: (token, cid, body) => request(`/api/pro/messages/${id(cid)}`, { method: 'POST', token, body }),
  proMessaging: (token, enabled) => request('/api/pro/messaging', { method: 'PUT', token, body: { enabled } }),

  // Moderation: kind is stories | contributions | experts | reports | accounts
  adminList: (token, kind, status) => request(`/api/admin/${kind}${q({ status })}`, { token }),
  adminAct: (token, kind, itemId, body) => request(`/api/admin/${kind}/${id(itemId)}`, { method: 'POST', token, body }),
  adminCreateModerator: (token, data) => request('/api/admin/accounts', { method: 'POST', token, body: data }),
  audit: (token) => request('/api/admin/audit', { token }),
}