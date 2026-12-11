import type { LucideIcon } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer } from 'recharts'
import { formatNumber } from './dashboardFormatters'

export type StatBadgeTone = 'purple' | 'red' | 'green' | 'amber' | 'blue'

export interface DashboardCardProps {
  title: string
  value: number
  description: string
  icon: LucideIcon
  color: string
  badgeText?: string
  badgeTone?: StatBadgeTone
  sparkValues?: number[]
  sparkColor?: string
}

const BADGE_STYLES: Record<StatBadgeTone, string> = {
  purple: 'bg-violet-100 text-violet-700',
  red: 'bg-rose-100 text-rose-600',
  green: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  blue: 'bg-blue-100 text-blue-700',
}

export function DashboardCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  badgeText,
  badgeTone = 'purple',
  sparkValues = [35, 65, 45, 85, 55],
  sparkColor = '#7c3aed',
}: DashboardCardProps) {
  const miniData = sparkValues.map((val, index) => ({
    idx: index,
    val,
  }))

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition hover:border-violet-200 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        {badgeText ? (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_STYLES[badgeTone]}`}
          >
            {badgeText}
          </span>
        ) : (
          <span className={`inline-flex rounded-lg p-2 ${color}`}>
            <Icon size={16} />
          </span>
        )}

        {!badgeText && (
          <span className={`inline-flex rounded-lg p-2 ${color}`}>
            <Icon size={16} />
          </span>
        )}
      </div>

      <p className="mt-3 text-xs font-medium text-slate-500 sm:text-[13px]">
        {title}
      </p>

      <div className="mt-1.5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-[28px]">
            {formatNumber(value)}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            {description}
          </p>
        </div>

        <div className="h-10 w-14 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={miniData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <Bar dataKey="val" radius={[3, 3, 0, 0]} barSize={5}>
                {miniData.map((entry, idx) => (
                  <Cell
                    key={entry.idx}
                    fill={
                      idx === miniData.length - 1
                        ? sparkColor
                        : `${sparkColor}55`
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default DashboardCard