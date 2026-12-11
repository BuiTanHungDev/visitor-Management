import { useMemo, useState } from 'react'
import { Clock, DoorClosed, DoorOpen, Search, UserCheck } from 'lucide-react'
import type { GateVisitorLog, GateVisitStatus } from '../types/dashboard.types'

type StatusFilter = 'ALL' | GateVisitStatus

const VISIT_STATUS_META: Record<
  GateVisitStatus,
  { label: string; badgeClass: string }
> = {
  INSIDE: {
    label: 'Đang trong đơn vị',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  CHECKED_OUT: {
    label: 'Đã ra cổng',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  EXPECTED: {
    label: 'Chờ vào cổng',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
}

function formatDateTime(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export interface GateVisitorsTableProps {
  visitors: GateVisitorLog[]
}

export function GateVisitorsTable({ visitors }: GateVisitorsTableProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')

  const counts = useMemo(() => {
    let inside = 0
    let checkedOut = 0
    for (const item of visitors) {
      if (item.status === 'INSIDE') inside += 1
      if (item.status === 'CHECKED_OUT') checkedOut += 1
    }
    return {
      all: visitors.length,
      inside,
      checkedOut,
    }
  }, [visitors])

  const filteredVisitors = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return visitors.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false
      }

      if (!keyword) return true

      return (
        item.visitorName.toLowerCase().includes(keyword) ||
        (item.idNumber ?? '').toLowerCase().includes(keyword) ||
        item.soldierName.toLowerCase().includes(keyword) ||
        item.unitCode.toLowerCase().includes(keyword) ||
        item.unitName.toLowerCase().includes(keyword)
      )
    })
  }, [visitors, search, statusFilter])

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
      {/* Header + Tìm kiếm + Lọc nhanh */}
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <UserCheck size={18} className="text-violet-700" />
            <h2 className="text-base font-bold text-slate-900">
              Quản lý ra vào cổng (Chi tiết thân nhân)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Theo dõi thời gian check-in, check-out và trạng thái hiện diện của
            từng người thăm.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Tabs lọc trạng thái */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INSIDE')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                statusFilter === 'INSIDE'
                  ? 'bg-white text-amber-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DoorOpen size={13} />
              Đang vào ({counts.inside})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('CHECKED_OUT')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                statusFilter === 'CHECKED_OUT'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DoorClosed size={13} />
              Đã ra ({counts.checkedOut})
            </button>
          </div>

          {/* Ô tìm kiếm */}
          <div className="relative min-w-[220px]">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm thân nhân, quân nhân, đơn vị..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Bảng danh sách người cụ thể */}
      {filteredVisitors.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50/80 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Thân nhân</th>
                <th className="px-4 py-3 font-semibold">Quân nhân được thăm</th>
                <th className="px-4 py-3 font-semibold">Đơn vị</th>
                <th className="px-4 py-3 font-semibold">Giờ vào</th>
                <th className="px-4 py-3 font-semibold">Giờ ra</th>
                <th className="px-4 py-3 text-right font-semibold">
                  Trạng thái
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredVisitors.map((item) => {
                const meta = VISIT_STATUS_META[item.status]

                return (
                  <tr
                    key={item.id}
                    className="transition hover:bg-violet-50/30"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {item.visitorName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {[item.relationship, item.idNumber]
                          .filter(Boolean)
                          .join(' · ') || 'Thân nhân thăm khách'}
                      </p>
                    </td>

                    <td className="px-4 py-3 font-medium text-slate-800">
                      {item.soldierName}
                    </td>

                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-800">
                        {item.unitCode}
                      </span>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {item.unitName}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-xs tabular-nums text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} className="text-emerald-600" />
                        {formatDateTime(item.checkInTime)}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs tabular-nums text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} className="text-slate-400" />
                        {formatDateTime(item.checkOutTime)}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-8 text-center text-sm text-slate-400">
          Không có bản ghi ra/vào cổng phù hợp với bộ lọc hiện tại.
        </div>
      )}
    </section>
  )
}

export default GateVisitorsTable