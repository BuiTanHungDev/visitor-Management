import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  formatDate,
  formatTime,
  getDurationLabel,
  STATUS_META,
} from '../utils/gateTrackingFormatters'
import type { GateVisitorDetail } from '../types/gateTracking.types'

export interface GateVisitorLogsTableProps {
  items: GateVisitorDetail[]
  totalItems: number
  page: number
  size: number
  totalPages: number
  onSelectVisitor: (visitor: GateVisitorDetail) => void
  onChangePage: (nextPage: number) => void
  onChangeSize: (nextSize: number) => void
}

export function GateVisitorLogsTable({
  items,
  totalItems,
  page,
  size,
  totalPages,
  onSelectVisitor,
  onChangePage,
  onChangeSize,
}: GateVisitorLogsTableProps) {
  if (items.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Không có dữ liệu thân nhân ra/vào cổng trong kỳ báo cáo đã chọn.
      </div>
    )
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">STT</th>
              <th className="px-4 py-3 font-semibold">Ngày thăm</th>
              <th className="px-4 py-3 font-semibold">Thân nhân</th>
              <th className="px-4 py-3 font-semibold">Quân nhân được thăm</th>
              <th className="px-4 py-3 font-semibold">Đơn vị</th>
              <th className="px-4 py-3 font-semibold">Giờ vào</th>
              <th className="px-4 py-3 font-semibold">Giờ ra</th>
              <th className="px-4 py-3 font-semibold">Lưu trú</th>
              <th className="px-4 py-3 text-right font-semibold">Trạng thái</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {items.map((item, idx) => {
              const meta = STATUS_META[item.status]
              return (
                <tr
                  key={item.id}
                  onClick={() => onSelectVisitor(item)}
                  className="cursor-pointer transition hover:bg-blue-50/40"
                >
                  <td className="px-4 py-3 text-xs tabular-nums text-slate-400">
                    {(page - 1) * size + idx + 1}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium tabular-nums text-slate-700">
                    {formatDate(item.visitDate)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {item.visitorName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[item.relationship, item.idNumber]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {[item.soldierRank, item.soldierName]
                      .filter(Boolean)
                      .join(' ')}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.unitName}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {item.unitPath || item.unitCode}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-emerald-700">
                    {formatTime(item.checkInTime)}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-slate-700">
                    {formatTime(item.checkOutTime)}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                    {getDurationLabel(item.checkInTime, item.checkOutTime)}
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

      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-600 sm:flex-row">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={size}
            onChange={(e) => onChangeSize(Number(e.target.value))}
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span>
            dòng / trang · Tổng{' '}
            <strong className="text-slate-900">{totalItems}</strong> bản ghi
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChangePage(Math.max(1, page - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            Trước
          </button>
          <span className="px-2 font-semibold text-slate-800">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onChangePage(Math.min(totalPages, page + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
          >
            Sau
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </>
  )
}