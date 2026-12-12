
const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    UPDATE_PROFILE: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
    LOGOUT: '/auth/logout',
    // Quản lý phiên đăng nhập.
    REFRESH: '/auth/refresh',
    ACTIVITY: '/auth/activity',
  },

  REGISTRATION: {
    BASE: '/registrations',
    MY: '/registrations/my',
    ALL: '/registrations/all',
    DETAIL: (id: string) => `/registrations/${id}`,
    SUBMIT: (id: string) => `/registrations/${id}/submit`,

    PENDING_REVIEW: '/registrations/pending-review',
    START_REVIEW: (id: string) => `/registrations/${id}/start-review`,
    RETURN: (id: string) => `/registrations/${id}/return`,
    VERIFY: (id: string) => `/registrations/${id}/verify`,
    REVIEW_DETAIL: (id: string) => `/registrations/${id}/review`,

    PENDING_APPROVAL: '/registrations/pending-approval',
    APPROVE: (id: string) => `/registrations/${id}/approve`,
    REJECT: (id: string) => `/registrations/${id}/reject`,
  },
  DASHBOARD: {
    SUMMARY: '/dashboard/summary',
  },

  SOLDIER: {
    AVAILABLE_FOR_VISIT: '/soldiers/available-for-visit',
    RELATED_VISITORS: (soldierId: string) =>
      `/soldiers/${soldierId}/related-visitors`,
  },

  ORGANIZATION_UNIT: {
    BASE: '/organization-units',
    TREE: '/organization-units/tree',
    MANAGEMENT_TREE: '/organization-units/management-tree',
    CREATE: '/organization-units',
    UPDATE: (id: string) => `/organization-units/${id}`,
    DELETE: (id: string) => `/organization-units/${id}`,
    ACTIVATE: (id: string) => `/organization-units/${id}/activate`,
    DEACTIVATE: (id: string) => `/organization-units/${id}/deactivate`,
  },

  NOTIFICATION: {
    BASE: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_AS_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_AS_READ: '/notifications/read-all',
  },

  USER: {
    BASE: '/users',
    DETAIL: (userId: string) => `/users/${userId}`,
    CREATE_STAFF: '/users/staff',

    UPDATE: (userId: string) => `/users/${userId}`,
    LOCK: (userId: string) => `/users/${userId}/lock`,
    UNLOCK: (userId: string) => `/users/${userId}/unlock`,
    RESET_PASSWORD: (userId: string) =>
      `/users/${userId}/reset-password`,

    ROLES: (userId: string) => `/users/${userId}/roles`,
    REMOVE_ROLE: (userId: string, roleId: string) =>
      `/users/${userId}/roles/${roleId}`,
  },

  ROLE: {
    BASE: '/admin/roles',
    PERMISSIONS: '/admin/roles/permissions',
    DETAIL: (roleId: string) => `/admin/roles/${roleId}`,
    ROLE_PERMISSIONS: (roleId: string) =>
      `/admin/roles/${roleId}/permissions`,
  },
  ORGANIZATION_ASSIGNMENT: {
    BASE: '/organization-assignments',
    DEACTIVATE: (assignmentId: string) =>
      `/organization-assignments/${assignmentId}/deactivate`,
  },
  GATE: {
    VERIFY_QR: '/gate/verify-qr',
    TRACKING_VISITORS: '/gate-tracking/visitors',

    ATTENDANCE: (registrationId: string) =>
      `/gate/registrations/${registrationId}/attendance`,

    CHECK_IN: (registrationId: string) =>
      `/gate/registrations/${registrationId}/attendance/check-in`,

    CHECKOUT: (registrationId: string) =>
      `/gate/registrations/${registrationId}/checkout`,
  },


}

export default API_ENDPOINTS
