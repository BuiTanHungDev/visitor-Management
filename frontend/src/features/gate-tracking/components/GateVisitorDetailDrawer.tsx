import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  DoorClosed,
  DoorOpen,
  Phone,
  Shield,
  Users,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  formatDate,
  formatFullDateTime,
  getDurationLabel,
  STATUS_META,
} from '../utils/gateTrackingFormatters'
import type { GateVisitorDetail } from '../types/gateTracking.types'

export interface GateVisitorDetailDrawerProps {
  visitor: GateVisitorDetail | null
  onClose: () => void
}

export function GateVisitorDetailDrawer({
  visitor,
  onClose,
}: GateVisitorDetailDrawerProps) {
  if (!visitor) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs text-slate-400">Chi tiết lượt thăm</p>
            <h3 className="text-base font-bold text-slate-900">
              {visitor.visitorName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
            <span className="text-xs text-slate-500">Trạng thái</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                STATUS_META[visitor.status].badgeClass
              }`}
            >
              {STATUS_META[visitor.status].label}
            </span>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 px-3.5">
            <div className="flex justify-between py-2.5">
              <span className="flex items-center gap-2 text-slate-500">
                <Users size={15} /> Quan hệ
              </span>
              <span className="font-semibold">
                {visitor.relationship || '—'}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="flex items-center gap-2 text-slate-500">
                <CreditCard size={15} /> Số CCCD
              </span>
              <span className="font-mono font-semibold">
                {visitor.idNumber || '—'}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="flex items-center gap-2 text-slate-500">
                <Phone size={15} /> Điện thoại
              </span>
              <span className="font-semibold">
                {visitor.phoneNumber || '—'}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="flex items-center gap-2 text-slate-500">
                <Shield size={15} /> Quân nhân
              </span>
              <span className="font-semibold">
                {[visitor.soldierRank, visitor.soldierName]
                  .filter(Boolean)
                  .join(' ')}
              </span>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <span className="flex shrink-0 items-center gap-2 text-slate-500">
                <Building2 size={15} /> Đơn vị
              </span>
              <span className="text-right font-semibold">
                {visitor.unitName}
                <span className="block text-xs font-normal text-slate-400">
                  {visitor.unitPath || visitor.unitCode}
                </span>
              </span>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Calendar size={14} className="text-blue-700" />
              Ngày thăm: {formatDate(visitor.visitDate)}
            </div>
            <div className="flex items-center gap-2 font-semibold text-emerald-700">
              <DoorOpen size={14} />
              Giờ vào: {formatFullDateTime(visitor.checkInTime)}
            </div>
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <DoorClosed size={14} />
              Giờ ra: {formatFullDateTime(visitor.checkOutTime)}
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <Clock size={14} />
              Tổng thời gian lưu trú:{' '}
              {getDurationLabel(visitor.checkInTime, visitor.checkOutTime)}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Đóng
          </button>
          {visitor.registrationId && (
            <Link
              to={`/registrations/${visitor.registrationId}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Xem hồ sơ gốc
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}