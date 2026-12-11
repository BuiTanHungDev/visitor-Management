import { Activity, CalendarDays } from 'lucide-react'
import {
  formatDate,
  getDaysAgo,
  getFirstDayOfMonth,
  getToday,
} from './dashboardFormatters'

interface DashboardFilterBarProps {
  fromDate: string
  toDate: string
  appliedFromDate?: string
  appliedToDate?: string
  loading: boolean
  onChangeFromDate: (value: string) => void
  onChangeToDate: (value: string) => void
  onApplyFilter: () => void
  onSelectPreset: (from: string, to: string) => void
}

export function DashboardFilterBar({
  fromDate,
  toDate,
  appliedFromDate,
  appliedToDate,
  loading,
  onChangeFromDate,
  onChangeToDate,
  onApplyFilter,
  onSelectPreset,
}: DashboardFilterBarProps) {
  const today = getToday()

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={19} className="text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">
              Thống kê tổng quan
            </h2>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectPreset(getDaysAgo(6), today)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              7 ngày qua
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset(getDaysAgo(29), today)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              30 ngày qua
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset(getFirstDayOfMonth(), today)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Đầu tháng đến nay
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="dashboard-from-date"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Từ ngày
            </label>
            <input
              id="dashboard-from-date"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => onChangeFromDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex-1">
            <label
              htmlFor="dashboard-to-date"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Đến ngày
            </label>
            <input
              id="dashboard-to-date"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              max={today}
              onChange={(event) => onChangeToDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <button
            type="button"
            onClick={onApplyFilter}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Activity size={16} />
            Lọc dữ liệu
          </button>
        </div>
      </div>

      {appliedFromDate && appliedToDate && (
        <p className="mt-3 text-xs text-slate-400">
          Dữ liệu từ {formatDate(appliedFromDate)} đến{' '}
          {formatDate(appliedToDate)}
        </p>
      )}
    </section>
  )
}