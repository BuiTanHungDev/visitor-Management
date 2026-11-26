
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
}

export default API_ENDPOINTS
