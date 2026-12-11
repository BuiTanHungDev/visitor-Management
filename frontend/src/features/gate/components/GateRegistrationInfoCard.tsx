import { ScanLine, ShieldCheck, UserRound } from 'lucide-react'
import { formatDate, formatTime } from '../utils/gateScanFormatters'
import type { VerifyQrResponse } from '../types/gate.types'

export interface GateRegistrationInfoCardProps {
  registration: VerifyQrResponse | null
}

export function GateRegistrationInfoCard({
  registration,
}: GateRegistrationInfoCardProps) {
  const verificationBoxClass = registration?.checkoutOnly
    ? 'bg-amber-50 text-amber-800'
    : registration?.completed
      ? 'bg-blue-50 text-blue-700'
      : registration?.valid
        ? 'bg-green-50 text-green-700'
        : 'bg-red-50 text-red-700'

  const verificationTitle = registration?.checkoutOnly
    ? 'QR hết hạn – chỉ được Checkout'
    : registration?.completed
      ? 'Đăng ký đã hoàn tất'
      : registration?.valid
        ? 'Mã QR hợp lệ'
        : 'Mã QR không hợp lệ'

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:text-base">
        <ShieldCheck size={18} className="shrink-0" />
        <span>Thông tin đăng ký</span>
      </h2>

      {!registration && (
        <div className="flex min-h-52 flex-col items-center justify-center px-3 text-center text-slate-400 sm:min-h-64">
          <ScanLine size={40} strokeWidth={1.3} />
          <p className="mt-3 text-xs sm:text-sm">
            Quét hoặc nhập mã QR để xem thông tin đăng ký.
          </p>
        </div>
      )}

      {registration && (
        <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
          <div
            className={`rounded-lg p-3 text-xs font-medium sm:text-sm ${verificationBoxClass}`}
          >
            {verificationTitle}
            <p className="mt-1 break-words font-normal">
              {registration.message}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Mã đăng ký</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                {registration.registrationCode || '—'}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Ngày thăm</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatDate(registration.visitDate)}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Giờ đến</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatTime(registration.expectedArrivalTime)}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Giờ rời dự kiến</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatTime(registration.expectedDepartureTime)}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 sm:pt-4">
            <div className="flex items-start gap-2 text-xs sm:items-center sm:text-sm">
              <ShieldCheck
                size={17}
                className="mt-0.5 shrink-0 text-slate-400 sm:mt-0"
              />
              <span className="shrink-0 text-slate-500">Quân nhân:</span>
              <strong className="break-words text-slate-800">
                {registration.soldierRank ? `${registration.soldierRank} ` : ''}
                {registration.soldierName || '—'}
              </strong>
            </div>

            <div className="flex items-start gap-2 text-xs sm:items-center sm:text-sm">
              <UserRound
                size={17}
                className="mt-0.5 shrink-0 text-slate-400 sm:mt-0"
              />
              <span className="shrink-0 text-slate-500">Người đăng ký:</span>
              <strong className="break-words text-slate-800">
                {registration.registrantName || '—'}
              </strong>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}