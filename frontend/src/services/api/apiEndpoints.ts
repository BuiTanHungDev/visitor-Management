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
    DETAIL: (id: string) => `/registrations/${id}`,
    SUBMIT: (id: string) => `/registrations/${id}/submit`,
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