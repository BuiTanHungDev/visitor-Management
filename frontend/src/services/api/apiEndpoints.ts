
const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
  },

  REGISTRATION: {
    BASE: '/registrations',
    MY: '/registrations/my',
    ALL: '/registrations/all',
    DETAIL: (id: string) => `/registrations/${id}`,
    SUBMIT: (id: string) => `/registrations/${id}/submit`,

    // Quy trình tiếp nhận và xử lý hồ sơ.
    PENDING_REVIEW: '/registrations/pending-review',
    START_REVIEW: (id: string) =>
      `/registrations/${id}/start-review`,
    RETURN: (id: string) =>
      `/registrations/${id}/return`,
    VERIFY: (id: string) =>
      `/registrations/${id}/verify`,
    REVIEW_DETAIL: (id: string) =>
      `/registrations/${id}/review`,

    // Quy trình chỉ huy phê duyệt hồ sơ.
    PENDING_APPROVAL: '/registrations/pending-approval',
    APPROVE: (id: string) => `/registrations/${id}/approve`,
    REJECT: (id: string) => `/registrations/${id}/reject`,
  },

  SOLDIER: {
    AVAILABLE_FOR_VISIT: '/soldiers/available-for-visit',
    RELATED_VISITORS: (soldierId: string) =>
      `/soldiers/${soldierId}/related-visitors`,
  },

  ORGANIZATION_UNIT: {
    TREE: '/organization-units/tree',
  },
}

export default API_ENDPOINTS
