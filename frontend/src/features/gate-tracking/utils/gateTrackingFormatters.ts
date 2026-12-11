import type { GateVisitStatus, ReportPeriodMode } from '../types/gateTracking.types'

export const MONTHS_VI = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
]

export const STATUS_META: Record<
  GateVisitStatus,
  { label: string; badgeClass: string }
> = {
  INSIDE: {
    label: 'Đang ở trong đơn vị',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  CHECKED_OUT: {
    label: 'Đã ra cổng',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  EXPECTED: {
    label: 'Chưa vào cổng',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
}

export function getTodayStr(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getCurrentYear(): number {
  return new Date().getFullYear()
}

export function getCurrentMonth(): number {
  return new Date().getMonth() + 1
}

export function resolveDateRange(
  mode: ReportPeriodMode,
  dayVal: string,
  monthYearVal: number,
  monthVal: number,
  yearVal: number,
  rangeFrom: string,
  rangeTo: string,
): { fromDate: string; toDate: string } {
  if (mode === 'DAY') {
    return { fromDate: dayVal, toDate: dayVal }
  }
  if (mode === 'MONTH') {
    const mStr = String(monthVal).padStart(2, '0')
    const lastDay = new Date(monthYearVal, monthVal, 0).getDate()
    return {
      fromDate: `${monthYearVal}-${mStr}-01`,
      toDate: `${monthYearVal}-${mStr}-${String(lastDay).padStart(2, '0')}`,
    }
  }
  if (mode === 'YEAR') {
    return {
      fromDate: `${yearVal}-01-01`,
      toDate: `${yearVal}-12-31`,
    }
  }
  return { fromDate: rangeFrom, toDate: rangeTo }
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

export function formatTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatFullDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getDurationLabel(
  checkInTime?: string | null,
  checkOutTime?: string | null,
): string {
  if (!checkInTime) return '—'
  const start = new Date(checkInTime).getTime()
  const end = checkOutTime ? new Date(checkOutTime).getTime() : Date.now()
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '—'

  const totalMinutes = Math.floor((end - start) / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours > 0 ? `${hours}g ${minutes}p` : `${minutes} phút`
}

export function downloadCsv(
  headers: string[],
  rows: (string | number)[][],
  filename: string,
): void {
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
      )
      .join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}