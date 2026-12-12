import type { RegistrationStatus } from '../types/registration.types'

export interface StatusMeta {
  label: string
  badgeClassName: string
}

export const REGISTRATION_STATUS_MAP: Record<
  RegistrationStatus | string,
  StatusMeta
> = {
  DRAFT: {
    label: 'Bản nháp',
    badgeClassName: 'bg-yellow-100 text-yellow-700 ring-yellow-200',
  },
  SUBMITTED: {
    label: 'Đã gửi hồ sơ',
    badgeClassName: 'bg-blue-100 text-blue-700 ring-blue-200',
  },
  UNDER_REVIEW: {
    label: 'Đang tiếp nhận xử lý',
    badgeClassName: 'bg-amber-100 text-amber-700 ring-amber-200',
  },
  RETURNED: {
    label: 'Đã trả lại – cần chỉnh sửa',
    badgeClassName: 'bg-orange-100 text-orange-700 ring-orange-200',
  },
  VERIFIED: {
    label: 'Đã xác minh',
    badgeClassName: 'bg-indigo-100 text-indigo-700 ring-indigo-200',
  },
  APPROVED: {
    label: 'Đã phê duyệt',
    badgeClassName: 'bg-green-100 text-green-700 ring-green-200',
  },
  REJECTED: {
    label: 'Đã từ chối',
    badgeClassName: 'bg-red-100 text-red-700 ring-red-200',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClassName: 'bg-gray-100 text-gray-700 ring-gray-200',
  },
}

export const UNIT_LEVEL_LABELS = [
  'Trung đoàn / Đơn vị',
  'Tiểu đoàn',
  'Đại đội',
  'Trung đội',
  'Tiểu đội',
]

export function formatDate(
  value?: string | null,
  fallback = 'Chưa có thông tin',
) {
  if (!value) return fallback
  const parts = value.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return value
}

export function formatTime(value?: string | null, fallback = '--:--') {
  if (!value) return fallback
  return value.slice(0, 5)
}

export function formatDateTime(
  value?: string | null,
  fallback = 'Chưa ghi nhận',
) {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN')
}

export function formatIdentityDocumentType(type?: string | null) {
  if (!type) return 'Chưa có thông tin'
  switch (type.toUpperCase()) {
    case 'CCCD':
      return 'Căn cước công dân'
    case 'CMND':
      return 'Chứng minh nhân dân'
    case 'PASSPORT':
      return 'Hộ chiếu'
    default:
      return type
  }
}

export function formatRegistrationChannel(channel?: string | null) {
  switch (channel) {
    case 'ONLINE':
      return 'Đăng ký trực tuyến'
    case 'MANUAL':
      return 'Đăng ký trực tiếp tại cổng'
    default:
      return channel || 'Chưa có thông tin'
  }
}