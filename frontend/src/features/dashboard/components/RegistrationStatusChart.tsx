import { useMemo } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import {
  formatNumber,
  mapStatusChartData,
  type ChartTooltipPayloadItem,
} from './dashboardFormatters'
import type { RegistrationStatusStat } from '../types/dashboard.types'

interface StatusChartTooltipProps {
  active?: boolean
  payload?: ChartTooltipPayloadItem[]
}

function StatusChartTooltip({ active, payload }: StatusChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <div className="flex items-center gap-2 text-xs">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-semibold text-slate-800">{item.name}:</span>
        <span className="font-bold tabular-nums text-slate-900">
          {formatNumber(Number(item.value ?? 0))} hồ sơ
        </span>
      </div>
    </div>
  )
}

interface RegistrationStatusChartProps {
  statuses: RegistrationStatusStat[]
}

export function RegistrationStatusChart({
  statuses,
}: RegistrationStatusChartProps) {
  const chartData = useMemo(() => mapStatusChartData(statuses), [statuses])

  const totalCount = useMemo(
    () => chartData.reduce((sum, item) => sum + item.value, 0),
    [chartData],
  )

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Trạng thái hồ sơ
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Phân bố theo trạng thái xử lý
          </p>
        </div>
        <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
          {formatNumber(totalCount)} hồ sơ
        </span>
      </div>

      {chartData.length > 0 ? (
        <div className="space-y-4">
          <div className="relative mx-auto h-48 w-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={3}
                  stroke="none"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<StatusChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-slate-400">
                Tổng cộng
              </span>
              <span className="text-lg font-bold tabular-nums text-slate-900">
                {formatNumber(totalCount)}
              </span>
            </div>
          </div>

          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {chartData.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-slate-600">
                    {item.name}
                  </span>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-slate-800">
                  {formatNumber(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex h-56 items-center justify-center text-sm text-slate-400">
          Chưa có dữ liệu trạng thái hồ sơ.
        </div>
      )}
    </div>
  )
}