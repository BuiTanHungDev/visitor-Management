import {
  CheckCircle2,
  Clock,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Users,
} from 'lucide-react'
import {
  formatDate,
  formatDateTime,
  getAttendanceStatus,
} from '../utils/gateScanFormatters'
import type {
  AttendanceResponse,
  RegistrationParticipant,
} from '../types/gate.types'

export interface GateParticipantCheckInListProps {
  activeParticipants: RegistrationParticipant[]
  attendance: AttendanceResponse[]
  notes: Record<string, string>
  checkoutOnly?: boolean
  completed?: boolean
  loadingAttendance: boolean
  checkingInId: string | null
  isCheckingOut: boolean
  onRefresh: () => void
  onCheckout: () => void
  onChangeNote: (participantId: string, value: string) => void
  onCheckIn: (participant: RegistrationParticipant) => void
}

export function GateParticipantCheckInList({
  activeParticipants,
  attendance,
  notes,
  checkoutOnly = false,
  completed = false,
  loadingAttendance,
  checkingInId,
  isCheckingOut,
  onRefresh,
  onCheckout,
  onChangeNote,
  onCheckIn,
}: GateParticipantCheckInListProps) {
  const getParticipantAttendance = (participantId: string) =>
    attendance.find((item) => item.participantId === participantId)

  const activeAttendance = activeParticipants
    .map((participant) => getParticipantAttendance(participant.participantId))
    .filter((item): item is AttendanceResponse => item !== undefined)

  const checkedInCount = activeAttendance.filter(
    (item) => item.status === 'CHECKED_IN' || item.status === 'COMPLETED',
  ).length

  const completedCount = activeAttendance.filter(
    (item) => item.status === 'COMPLETED',
  ).length

  const totalParticipants = activeParticipants.length

  const canCheckout =
    totalParticipants > 0 &&
    !loadingAttendance &&
    !isCheckingOut &&
    attendance.length >= totalParticipants &&
    activeAttendance.length === totalParticipants &&
    activeAttendance.every((item) => item.status === 'CHECKED_IN')

  const isCheckoutCompleted =
    completed ||
    (totalParticipants > 0 &&
      activeAttendance.length === totalParticipants &&
      activeAttendance.every((item) => item.status === 'COMPLETED'))

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:text-base">
            <Users size={18} className="shrink-0" />
            <span>Danh sách thân nhân tham gia</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {checkoutOnly
              ? 'QR đã hết hạn. Chỉ được phép Checkout toàn bộ nhóm.'
              : completed
                ? 'Toàn bộ thân nhân đã Checkout hoàn tất.'
                : 'Đối chiếu giấy tờ và xác nhận từng người tại cổng.'}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loadingAttendance || isCheckingOut}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <RefreshCw
              size={16}
              className={loadingAttendance ? 'animate-spin' : ''}
            />
            Làm mới
          </button>

          <button
            type="button"
            onClick={onCheckout}
            disabled={!canCheckout || checkingInId !== null || completed}
            title={
              isCheckoutCompleted
                ? 'Toàn bộ thân nhân đã Checkout'
                : canCheckout
                  ? 'Checkout toàn bộ thân nhân đã Check-in'
                  : 'Chỉ có thể Checkout khi tất cả thân nhân ACTIVE đã Check-in'
            }
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {isCheckingOut ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <LogOut size={16} />
            )}
            {isCheckingOut ? 'Đang Checkout...' : 'Checkout cả nhóm'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50 p-3 sm:gap-3 sm:p-4">
        <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
          <p className="text-[11px] text-slate-500 sm:text-xs">Tổng số người</p>
          <p className="mt-1 text-lg font-bold text-slate-800 sm:text-xl">
            {totalParticipants}
          </p>
        </div>

        <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
          <p className="text-[11px] text-slate-500 sm:text-xs">Đã Check-in</p>
          <p className="mt-1 text-lg font-bold text-green-700 sm:text-xl">
            {checkedInCount}
          </p>
        </div>

        <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
          <p className="text-[11px] text-slate-500 sm:text-xs">Đã Checkout</p>
          <p className="mt-1 text-lg font-bold text-blue-700 sm:text-xl">
            {completedCount}
          </p>
        </div>
      </div>

      <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
        {isCheckoutCompleted ? (
          <p className="text-sm font-medium text-blue-700">
            Toàn bộ thân nhân ACTIVE đã Checkout hoàn tất.
          </p>
        ) : checkoutOnly ? (
          <p className="text-sm font-medium text-amber-700">
            QR đã hết hạn tiếp nhận. Chỉ được Checkout cả nhóm; không thể
            Check-in thêm.
          </p>
        ) : canCheckout ? (
          <p className="text-sm font-medium text-green-700">
            Tất cả thân nhân ACTIVE đã Check-in. Có thể Checkout cả nhóm.
          </p>
        ) : (
          <p className="text-sm text-slate-600">
            Còn {Math.max(0, totalParticipants - checkedInCount)} thân nhân
            ACTIVE chưa Check-in.
          </p>
        )}
      </div>

      {loadingAttendance ? (
        <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500 sm:p-10 sm:text-sm">
          <LoaderCircle size={18} className="animate-spin" />
          <span>Đang tải danh sách điểm danh...</span>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {activeParticipants.map((participant) => {
            const record = getParticipantAttendance(participant.participantId)
            const status = getAttendanceStatus(record?.status)
            const isCheckedIn =
              record?.status === 'CHECKED_IN' || record?.status === 'COMPLETED'
            const isProcessing = checkingInId === participant.participantId

            return (
              <div
                key={participant.participantId}
                className="space-y-3 p-4 sm:p-5"
              >
                <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start sm:gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-semibold text-slate-800 sm:text-base">
                        {participant.fullName}
                      </h3>

                      {participant.representative && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                          Người đại diện
                        </span>
                      )}
                    </div>

                    <div className="mt-2 space-y-1 break-words text-xs text-slate-500 sm:text-sm">
                      <p>
                        Giấy tờ: {participant.identityDocumentType || '—'}
                        {' · '}
                        {participant.identityDocumentNumber || '—'}
                      </p>
                      <p>
                        Quan hệ: {participant.relationshipType || '—'}
                        {' · '}
                        SĐT: {participant.phone || '—'}
                      </p>
                      <p>Ngày sinh: {formatDate(participant.dateOfBirth)}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                    >
                      {status.label}
                    </span>

                    {record?.checkedInAt && (
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock size={13} className="shrink-0" />
                        <span>{formatDateTime(record.checkedInAt)}</span>
                      </span>
                    )}
                  </div>
                </div>

                {record?.status === 'NOT_ARRIVED' &&
                  !checkoutOnly &&
                  !completed && (
                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
                      <input
                        value={notes[participant.participantId] || ''}
                        onChange={(event) =>
                          onChangeNote(
                            participant.participantId,
                            event.target.value,
                          )
                        }
                        maxLength={500}
                        placeholder="Ghi chú đối chiếu (không bắt buộc)"
                        className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />

                      <button
                        type="button"
                        onClick={() => onCheckIn(participant)}
                        disabled={
                          isProcessing ||
                          checkingInId !== null ||
                          isCheckingOut ||
                          isCheckoutCompleted
                        }
                        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isProcessing ? (
                          <LoaderCircle size={16} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={16} />
                        )}
                        Xác nhận vào cổng
                      </button>
                    </div>
                  )}

                {isCheckedIn && (
                  <p className="break-words border-t border-slate-100 pt-3 text-xs text-green-700">
                    Đã xác nhận bởi:{' '}
                    {record?.checkedInByName || 'Cán bộ cổng'}
                  </p>
                )}
              </div>
            )
          })}

          {activeParticipants.length === 0 && (
            <p className="p-8 text-center text-xs text-slate-500 sm:text-sm">
              Đăng ký chưa có người tham gia.
            </p>
          )}
        </div>
      )}
    </section>
  )
}