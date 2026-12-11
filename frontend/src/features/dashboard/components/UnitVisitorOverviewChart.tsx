import { useMemo } from 'react'
import { Users } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatNumber } from './dashboardFormatters'
import type { OrganizationUnitStat } from '../types/dashboard.types'

interface RegimentOverviewProps {
  units: OrganizationUnitStat[]
}

export function UnitVisitorOverviewChart({ units }: RegimentOverviewProps) {
  const stats = useMemo(() => {
    const totalParticipants = units.reduce(
      (sum, u) => sum + (u.participantCount ?? 0),
      0,
    )
    const checkedIn = units.reduce(
      (sum, u) => sum + (u.checkedInCount ?? 0),
      0,
    )
    const checkedOut = units.reduce(
      (sum, u) => sum + (u.checkedOutCount ?? 0),
      0,
    )

    const inside = Math.max(0, checkedIn - checkedOut)
    const notArrived = Math.max(0, totalParticipants - checkedIn)

    const segments = [
      { name: 'Đã ra cổng', value: checkedOut, color: '#0ea5e9' },
      { name: 'Đang ở trong Trung đoàn', value: inside, color: '#f59e0b' },
      { name: 'Chưa vào cổng', value: notArrived, color: '#cbd5e1' },
    ]

    return {
      totalParticipants,
      checkedIn,
      segments,
    }
  }, [units])

  if (!units.length) return null

  const hasData = stats.totalParticipants > 0

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users size={18} className="text-violet-700" />
            <h2 className="text-base font-bold text-slate-900">
              Tổng số khách thăm toàn Trung đoàn
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Cơ cấu hiện diện của toàn bộ thân nhân đăng ký trong kỳ báo cáo.
          </p>
        </div>

        <span className="self-start rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 sm:self-auto">
          Đã vào cổng: {formatNumber(stats.checkedIn)} /{' '}
          {formatNumber(stats.totalParticipants)} khách
        </span>
      </div>

      {!hasData ? (
        <p className="py-10 text-center text-sm text-slate-400">
          Chưa có lượt khách thăm nào trong khoảng thời gian này.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          {/* Biểu đồ Donut bên trái */}
          <div className="relative h-56 md:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.segments}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {stats.segments.map((item, idx) => (
                    <Cell key={idx} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [
                    `${formatNumber(Number(value ?? 0))} khách`,
                    'Số lượng',
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-slate-400">
                Tổng khách
              </span>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {formatNumber(stats.totalParticipants)}
              </span>
            </div>
          </div>

          {/* Chú giải 3 nhóm số liệu bên phải */}
          <div className="space-y-3 md:col-span-7">
            {stats.segments.map((item) => {
              const percent =
                stats.totalParticipants > 0
                  ? Math.round((item.value / stats.totalParticipants) * 100)
                  : 0

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {item.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {formatNumber(item.value)} khách
                    </span>
                    <span className="w-12 rounded-md bg-white px-2 py-0.5 text-right text-xs font-semibold text-slate-500 tabular-nums">
                      {percent}%
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default UnitVisitorOverviewChart