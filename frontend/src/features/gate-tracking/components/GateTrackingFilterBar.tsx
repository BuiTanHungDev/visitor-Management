import { Search } from 'lucide-react'
import { MONTHS_VI } from '../utils/gateTrackingFormatters'
import type {
  GateVisitStatus,
  ReportPeriodMode,
  UnitReportItem,
} from '../types/gateTracking.types'

export interface GateTrackingFilterBarProps {
  periodMode: ReportPeriodMode
  dayValue: string
  monthValue: number
  monthYearValue: number
  yearValue: number
  rangeFrom: string
  rangeTo: string
  yearOptions: number[]
  unitSummaries: UnitReportItem[]
  selectedUnitId: string
  status: 'ALL' | GateVisitStatus
  keyword: string
  loading: boolean
  onChangePeriodMode: (mode: ReportPeriodMode) => void
  onChangeDayValue: (val: string) => void
  onChangeMonthValue: (val: number) => void
  onChangeMonthYearValue: (val: number) => void
  onChangeYearValue: (val: number) => void
  onChangeRangeFrom: (val: string) => void
  onChangeRangeTo: (val: string) => void
  onChangeUnitId: (val: string) => void
  onChangeStatus: (val: 'ALL' | GateVisitStatus) => void
  onChangeKeyword: (val: string) => void
  onApplyFilter: () => void
}

export function GateTrackingFilterBar({
  periodMode,
  dayValue,
  monthValue,
  monthYearValue,
  yearValue,
  rangeFrom,
  rangeTo,
  yearOptions,
  unitSummaries,
  selectedUnitId,
  status,
  keyword,
  loading,
  onChangePeriodMode,
  onChangeDayValue,
  onChangeMonthValue,
  onChangeMonthYearValue,
  onChangeYearValue,
  onChangeRangeFrom,
  onChangeRangeTo,
  onChangeUnitId,
  onChangeStatus,
  onChangeKeyword,
  onApplyFilter,
}: GateTrackingFilterBarProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {(
            [
              { id: 'DAY', label: 'Theo ngày' },
              { id: 'MONTH', label: 'Theo tháng' },
              { id: 'YEAR', label: 'Theo năm' },
              { id: 'RANGE', label: 'Từ ngày – Đến ngày' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangePeriodMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                periodMode === tab.id
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {periodMode === 'DAY' && (
            <input
              type="date"
              value={dayValue}
              onChange={(e) => onChangeDayValue(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
            />
          )}

          {periodMode === 'MONTH' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={monthValue}
                onChange={(e) => onChangeMonthValue(Number(e.target.value))}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
              >
                {MONTHS_VI.map((label, idx) => (
                  <option key={label} value={idx + 1}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={monthYearValue}
                onChange={(e) => onChangeMonthYearValue(Number(e.target.value))}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    Năm {y}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodMode === 'YEAR' && (
            <select
              value={yearValue}
              onChange={(e) => onChangeYearValue(Number(e.target.value))}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
          )}

          {periodMode === 'RANGE' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={rangeFrom}
                onChange={(e) => onChangeRangeFrom(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
              />
              <span className="text-xs text-slate-400">đến</span>
              <input
                type="date"
                value={rangeTo}
                onChange={(e) => onChangeRangeTo(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-600"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <select
            value={selectedUnitId}
            onChange={(e) => onChangeUnitId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
          >
            <option value="ALL">Tất cả đơn vị</option>
            {unitSummaries.map((u) => (
              <option key={u.organizationUnitId} value={u.organizationUnitId}>
                {u.organizationUnitName} (
                {u.organizationUnitPath || u.organizationUnitCode})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={status}
            onChange={(e) =>
              onChangeStatus(e.target.value as 'ALL' | GateVisitStatus)
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="INSIDE">Đang ở trong đơn vị</option>
            <option value="CHECKED_OUT">Đã ra cổng</option>
            <option value="EXPECTED">Chưa vào cổng</option>
          </select>
        </div>

        <div className="relative sm:col-span-4">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => onChangeKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onApplyFilter()
            }}
            placeholder="Tên thân nhân, CCCD, quân nhân..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-sm text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={onApplyFilter}
            disabled={loading}
            className="w-full rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            Tra cứu
          </button>
        </div>
      </div>
    </section>
  )
}