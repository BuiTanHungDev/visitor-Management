import axios from 'axios'

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; detail?: string }
      | undefined

    return (
      data?.message ||
      data?.detail ||
      error.message ||
      'Không thể kết nối đến máy chủ.'
    )
  }

  return error instanceof Error
    ? error.message
    : 'Đã xảy ra lỗi không xác định.'
}

export function formatDate(value: string | null): string {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)

  return new Intl.DateTimeFormat('vi-VN').format(date)
}

export function formatTime(value: string | null): string {
  return value ? value.substring(0, 5) : '—'
}

export function formatDateTime(value: string | null): string {
  if (!value) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function getAttendanceStatus(status?: string) {
  switch (status) {
    case 'CHECKED_IN':
      return {
        label: 'Đã vào cổng',
        className: 'bg-green-100 text-green-700',
      }

    case 'COMPLETED':
      return {
        label: 'Đã hoàn tất',
        className: 'bg-blue-100 text-blue-700',
      }

    case 'NOT_ARRIVED':
      return {
        label: 'Chưa đến',
        className: 'bg-amber-100 text-amber-700',
      }

    default:
      return {
        label: status || 'Chưa xác định',
        className: 'bg-slate-100 text-slate-600',
      }
  }
}