import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { formatDateTime } from '../constants/registration.constants'
import type { VisitRegistration } from '../types/registration.types'

interface ReviewTimelineSectionProps {
  registration: VisitRegistration
}

export function ReviewTimelineSection({
  registration,
}: ReviewTimelineSectionProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3.5 sm:px-5 sm:py-4">
        <History size={20} className="shrink-0 text-blue-600" />
        <h2 className="text-sm font-semibold text-gray-900 sm:text-base">
          Nhật ký xử lý hồ sơ
        </h2>
      </div>

      <div className="space-y-4 p-4 sm:space-y-5 sm:p-5">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 shrink-0 text-gray-400" size={18} />
          <div>
            <p className="text-sm font-medium text-gray-900">Tạo hồ sơ</p>
            <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
              {formatDateTime(registration.createdAt)}
            </p>
          </div>
        </div>

        {registration.reviewedAt && (
          <div className="flex items-start gap-3">
            <ClipboardCheck
              className="mt-0.5 shrink-0 text-blue-600"
              size={18}
            />
            <div>
              <p className="text-sm font-medium text-gray-900">
                Cán bộ đã tiếp nhận hồ sơ
              </p>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                {formatDateTime(registration.reviewedAt)}
              </p>
            </div>
          </div>
        )}

        {registration.returnedAt && (
          <div className="flex items-start gap-3">
            <RotateCcw className="mt-0.5 shrink-0 text-orange-600" size={18} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900">
                Hồ sơ được trả để bổ sung
              </p>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                {formatDateTime(registration.returnedAt)}
              </p>
              {registration.returnReason && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-orange-50 p-3 text-xs text-orange-800 sm:text-sm">
                  Lý do: {registration.returnReason}
                </p>
              )}
            </div>
          </div>
        )}

        {registration.verifiedAt && (
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 shrink-0 text-indigo-600"
              size={18}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900">
                Hồ sơ đã được xác minh
              </p>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                {formatDateTime(registration.verifiedAt)}
              </p>
              {registration.verificationNotes && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-indigo-50 p-3 text-xs text-indigo-800 sm:text-sm">
                  Ghi chú: {registration.verificationNotes}
                </p>
              )}
            </div>
          </div>
        )}

        {registration.approvedAt && (
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 shrink-0 text-green-600"
              size={18}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900">
                Hồ sơ đã được phê duyệt
              </p>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                {formatDateTime(registration.approvedAt)}
              </p>
              {registration.approvalNotes && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-green-50 p-3 text-xs text-green-800 sm:text-sm">
                  Ghi chú: {registration.approvalNotes}
                </p>
              )}
            </div>
          </div>
        )}

        {registration.rejectedAt && (
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 shrink-0 text-red-600" size={18} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900">
                Hồ sơ đã bị từ chối
              </p>
              <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                {formatDateTime(registration.rejectedAt)}
              </p>
              {registration.rejectionReason && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-red-50 p-3 text-xs text-red-800 sm:text-sm">
                  Lý do: {registration.rejectionReason}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex items-start gap-3">
          <Clock className="mt-0.5 shrink-0 text-gray-400" size={18} />
          <div>
            <p className="text-sm font-medium text-gray-900">
              Cập nhật gần nhất
            </p>
            <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
              {formatDateTime(registration.updatedAt)}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}