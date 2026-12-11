import { useMemo, useState } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  formatDate,
  formatNumber,
  formatShortDate,
  type ChartTooltipPayloadItem,
} from './dashboardFormatters'
import type { DailyRegistrationStat } from '../types/dashboard.types'

interface DailyChartTooltipProps {
  active?: boolean
  payload?: ChartTooltipPayloadItem[]
  label?: string
}

function DailyChartTooltip({ active, payload, label }: DailyChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <p className="mb-2 text-xs font-semibold text-slate-800">
        Ngày {label ? formatDate(label) : ''}
      </p>
      <div className="space-y-1.5 text-xs">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {formatNumber(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

interface DailyRegistrationsChartProps {
  data: DailyRegistrationStat[]
}

export function DailyRegistrationsChart({ data }: DailyRegistrationsChartProps) {
  const activeDates = useMemo(
    () =>
      data.filter(
        (item) => item.registrationCount > 0 || item.participantCount > 0,
      ),
    [data],
  )

  const highlightCandidates = useMemo(() => {
    const source = activeDates.length > 0 ? activeDates : data
    return source.slice(-5)
  }, [activeDates, data])

  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const activeHighlightDate = useMemo(() => {
    if (
      selectedDate &&
      highlightCandidates.some((item) => item.date === selectedDate)
    ) {
      return selectedDate
    }
    if (highlightCandidates.length === 0) return null
    const maxItem = [...highlightCandidates].sort(
      (a, b) => b.registrationCount - a.registrationCount,
    )[0]
    return maxItem.date
  }, [selectedDate, highlightCandidates])

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Thống kê lượt đăng ký theo ngày
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Nhấn vào mốc nổi bật để làm nổi bật ngày tương ứng.
          </p>
        </div>

        <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
          {data.length} ngày dữ liệu
        </span>
      </div>

      {data.length > 0 ? (
        <div className="space-y-4">
          {/* Dải mốc nổi bật giống khối Statistics trên ảnh */}
          {highlightCandidates.length > 0 && (
            <div className="grid grid-cols-2 divide-x divide-slate-100 overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50 sm:grid-cols-5">
              {highlightCandidates.map((item) => {
                const isSelected = item.date === activeHighlightDate

                return (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => setSelectedDate(item.date)}
                    className={`flex flex-col justify-between p-3 text-left transition ${
                      isSelected
                        ? 'bg-gradient-to-b from-violet-500 to-violet-600 text-white shadow-sm'
                        : 'bg-white text-slate-800 hover:bg-violet-50/40'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-medium ${
                        isSelected ? 'text-violet-100' : 'text-slate-400'
                      }`}
                    >
                      {formatShortDate(item.date)}
                    </span>

                    <span className="mt-1 text-lg font-bold tabular-nums sm:text-xl">
                      {formatNumber(item.registrationCount)}
                    </span>

                    <span
                      className={`mt-1 text-[11px] ${
                        isSelected ? 'text-violet-100' : 'text-slate-500'
                      }`}
                    >
                      {formatNumber(item.participantCount)} khách
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Biểu đồ cột + vùng xu hướng Recharts */}
          <div className="h-64 w-full sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data}
                margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="participantAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<DailyChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="participantCount"
                  name="Người tham gia"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#participantAreaGrad)"
                />
                <Bar
                  dataKey="registrationCount"
                  name="Lượt đăng ký"
                  fill="#6d28d9"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="flex h-64 items-center justify-center text-sm text-slate-400">
          Chưa có dữ liệu đăng ký trong khoảng thời gian này.
        </div>
      )}
    </div>
  )
}