import type { RegistrationStatusStat } from '../types/dashboard.types'

export function formatLocalDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getToday() {
  return formatLocalDate(new Date())
}

export function getFirstDayOfMonth() {
  return `${getToday().slice(0, 7)}-01`
}

export function getDaysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return formatLocalDate(date)
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('vi-VN').format(value ?? 0)
}

export function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('vi-VN')
}

export function formatShortDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  })
}

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bản nháp',
  SUBMITTED: 'Đã gửi',
  UNDER_REVIEW: 'Đang xem xét',
  RETURNED: 'Yêu cầu bổ sung',
  VERIFIED: 'Đã xác minh',
  APPROVED: 'Đã phê duyệt',
  REJECTED: 'Từ chối',
  COORDINATING: 'Đang điều phối',
  READY_FOR_VISIT: 'Sẵn sàng thăm',
  CANCELLED: 'Đã hủy',
}

export const STATUS_HEX_COLORS: Record<string, string> = {
  DRAFT: '#94a3b8',
  SUBMITTED: '#3b82f6',
  UNDER_REVIEW: '#f59e0b',
  RETURNED: '#f97316',
  VERIFIED: '#06b6d4',
  APPROVED: '#10b981',
  REJECTED: '#ef4444',
  COORDINATING: '#8b5cf6',
  READY_FOR_VISIT: '#14b8a6',
  CANCELLED: '#cbd5e1',
}

export const SCOPE_LABELS: Record<string, string> = {
  REGIMENT: 'Phạm vi toàn Trung đoàn',
  ASSIGNED_UNITS: 'Các đơn vị được phân công',
  GATE: 'Hoạt động tại cổng',
  PERSONAL: 'Thông tin đăng ký cá nhân',
}

export interface ChartTooltipPayloadItem {
  name?: string
  value?: number
  color?: string
}

export function mapStatusChartData(statuses: RegistrationStatusStat[]) {
  return statuses
    .filter((item) => item.count > 0)
    .map((item) => ({
      status: item.status,
      name: STATUS_LABELS[item.status] ?? item.status,
      value: item.count,
      color: STATUS_HEX_COLORS[item.status] ?? '#3b82f6',
    }))
}
