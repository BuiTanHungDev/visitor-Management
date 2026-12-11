import { useMemo } from 'react'
import { DoorOpen } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  formatNumber,
  type ChartTooltipPayloadItem,
} from './dashboardFormatters'
import type { OrganizationUnitStat } from '../types/dashboard.types'

interface GateChartTooltipProps {
  active?: boolean
  payload?: ChartTooltipPayloadItem[]
  label?: string
}

function GateChartTooltip({ active, payload, label }: GateChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <p className="mb-2 text-xs font-semibold text-slate-800">{label}</p>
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

export interface GateActivityChartProps {
  units: OrganizationUnitStat[]
}

export function GateActivityChart({ units }: GateActivityChartProps) {
  const gateChartData = useMemo(() => {
    if (!units.length) return []

    return [...units]
      .filter((u) => u.checkedInCount > 0 || u.checkedOutCount > 0)
      .sort((a, b) => b.checkedInCount - a.checkedInCount)
      .slice(0, 8)
      .map((unit) => ({
        name: unit.organizationUnitCode || unit.organizationUnitName,
        checkedInCount: unit.checkedInCount,
        checkedOutCount: unit.checkedOutCount,
      }))
  }, [units])

  if (gateChartData.length === 0) return null

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <DoorOpen size={18} className="text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              Hoạt động vào / ra cổng theo đơn vị
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Đối chiếu lượt đã vào cổng và đã ra cổng tại các đơn vị.
          </p>
        </div>

        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          Check-in / Out
        </span>
      </div>

      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={gateChartData}
            margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#f1f5f9"
            />
            <XAxis
              dataKey="name"
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<GateChartTooltip />} />
            <Legend
              wrapperStyle={{
                fontSize: '12px',
                paddingTop: '8px',
              }}
            />
            <Bar
              dataKey="checkedInCount"
              name="Đã vào cổng"
              fill="#10b981"
              radius={[5, 5, 0, 0]}
              maxBarSize={24}
            />
            <Bar
              dataKey="checkedOutCount"
              name="Đã ra cổng"
              fill="#06b6d4"
              radius={[5, 5, 0, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default GateActivityChart