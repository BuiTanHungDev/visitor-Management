const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    UPDATE_PROFILE: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
    LOGOUT: '/auth/logout',
  },

  REGISTRATION: {
    BASE: '/registrations',
    MY: '/registrations/my',
    ALL: '/registrations/all',
    DETAIL: (id: string) => `/registrations/${id}`,
    SUBMIT: (id: string) => `/registrations/${id}/submit`,

    PENDING_REVIEW: '/registrations/pending-review',
    START_REVIEW: (id: string) =>
      `/registrations/${id}/start-review`,
    RETURN: (id: string) => `/registrations/${id}/return`,
    VERIFY: (id: string) => `/registrations/${id}/verify`,
    REVIEW_DETAIL: (id: string) => `/registrations/${id}/review`,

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

  NOTIFICATION: {
    BASE: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_AS_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_AS_READ: '/notifications/read-all',
  },
}

export default API_ENDPOINTS