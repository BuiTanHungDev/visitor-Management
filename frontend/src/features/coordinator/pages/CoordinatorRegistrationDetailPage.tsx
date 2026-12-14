
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  RefreshCw,
  LoaderCircle,
  CalendarDays,
  Clock,
  UserRound,
  Users,
  ShieldCheck,
  FileText,
  Building2,
  LogIn,
  LogOut,
} from 'lucide-react'

import coordinatorService from '../service/coordinatorService'
import type {
  VisitRegistration,
  VisitAttendance,
} from '../../registration/types/registration.types'

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bản nháp',
  SUBMITTED: 'Chờ tiếp nhận',
  UNDER_REVIEW: 'Đang xem xét',
  RETURNED: 'Yêu cầu bổ sung',
  VERIFIED: 'Đã xác minh',
  APPROVED: 'Đã phê duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
}

const STATUS_STYLES: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  SUBMITTED: 'bg-blue-100 text-blue-700',
  UNDER_REVIEW: 'bg-amber-100 text-amber-700',
  RETURNED: 'bg-orange-100 text-orange-700',
  VERIFIED: 'bg-cyan-100 text-cyan-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-slate-100 text-slate-500',
}

function InfoItem({
  label,
  value,
}: {
  label: string
  value?: string | null
}) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value || 'Chưa có thông tin'}
      </p>
    </div>
  )
}

function formatDateTime(value?: string | null) {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString('vi-VN')
}

function getAttendanceState(attendance?: VisitAttendance) {
  if (!attendance) {
    return {
      label: 'Chưa đến',
      style: 'bg-slate-100 text-slate-600',
      description: 'Chưa ghi nhận thông tin vào cổng.',
    }
  }

  if (attendance.gateExitConfirmedAt) {
    return {
      label: 'Đã ra cổng',
      style: 'bg-blue-100 text-blue-700',
      description: 'Đã hoàn tất xác nhận ra cổng và lượt thăm.',
    }
  }

  if (attendance.checkedInAt) {
    return {
      label: 'Đã vào cổng',
      style: 'bg-emerald-100 text-emerald-700',
      description: 'Đã ghi nhận thân nhân vào cổng.',
    }
  }

  return {
    label: attendance.status || 'Đang theo dõi',
    style: 'bg-amber-100 text-amber-700',
    description: 'Đã có bản ghi theo dõi.',
  }
}

function AttendanceTimeline({
  attendance,
}: {
  attendance?: VisitAttendance
}) {
  const events = [
    {
      label: 'Vào cổng',
      time: attendance?.checkedInAt,
      officer: attendance?.checkedInByName,
      icon: LogIn,
    },
    {
      label: 'Ra cổng',
      time: attendance?.gateExitConfirmedAt,
      officer: attendance?.gateExitConfirmedByName,
      icon: LogOut,
    },
  ]

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {events.map((event) => {
        const Icon = event.icon
        const completed = Boolean(event.time)

        return (
          <div
            key={event.label}
            className={`rounded-lg border p-3 ${completed
                ? 'border-emerald-200 bg-emerald-50/60'
                : 'border-slate-200 bg-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <Icon
                size={16}
                className={completed ? 'text-emerald-700' : 'text-slate-400'}
              />
              <p className="text-xs font-semibold text-slate-700">
                {event.label}
              </p>
            </div>

            <p className="mt-2 text-sm font-semibold text-slate-800">
              {formatDateTime(event.time) || 'Chưa thực hiện'}
            </p>

            {completed && (
              <p className="mt-1 text-xs text-slate-500">
                Cán bộ: {event.officer || 'Chưa có thông tin'}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function CoordinatorRegistrationDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [registration, setRegistration] =
    useState<VisitRegistration | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDetail = async () => {
    if (!id) {
      setError('Không tìm thấy mã đăng ký.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      const data = await coordinatorService.getRegistrationDetail(id)
      setRegistration(data)
    } catch (err) {
      console.error('Không thể tải chi tiết đăng ký:', err)
      setError(
        'Không thể tải chi tiết đăng ký hoặc hồ sơ không thuộc phạm vi quản lý.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDetail()
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-slate-500">
        <LoaderCircle size={22} className="animate-spin" />
        Đang tải thông tin...
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-700">
          {error || 'Không tìm thấy đăng ký.'}
        </p>

        <button
          onClick={() => void loadDetail()}
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-700"
        >
          <RefreshCw size={16} />
          Thử tải lại
        </button>

        <div>
          <Link
            to="/coordinator/registrations"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách
          </Link>
        </div>
      </div>
    )
  }

  const participants = registration.participants ?? []
  const attendances = registration.attendances ?? []

  const attendanceMap = new Map(
    attendances.map((attendance) => [
      attendance.participantId,
      attendance,
    ]),
  )

  const activeParticipants = participants.filter(
    (participant) => participant.status !== 'CANCELLED',
  )

  const checkedInCount = attendances.filter(
    (attendance) => Boolean(attendance.checkedInAt),
  ).length

  const checkedOutCount = attendances.filter(
    (attendance) => Boolean(attendance.gateExitConfirmedAt),
  ).length

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <Link
          to="/coordinator/registrations"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách đăng ký
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Chi tiết đăng ký thăm khách
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Mã đăng ký: {registration.registrationCode}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${STATUS_STYLES[registration.status] ??
              'bg-slate-100 text-slate-700'
              }`}
          >
            {STATUS_LABELS[registration.status] ?? registration.status}
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <UserRound className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">
                Thông tin quân nhân
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <InfoItem label="Họ và tên" value={registration.soldierName} />
              <InfoItem label="Cấp bậc" value={registration.soldierRank} />
              <InfoItem
                label="Mã đăng ký"
                value={registration.registrationCode}
              />
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Đơn vị quản lý
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-blue-700">
                  <Building2 size={16} />
                  {registration.soldierUnitFullPath ||
                    registration.soldierUnitName ||
                    'Chưa có thông tin đơn vị'}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <CalendarDays className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">Lịch thăm khách</h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <InfoItem label="Ngày thăm" value={registration.visitDate} />
              <InfoItem
                label="Giờ dự kiến đến"
                value={registration.expectedArrivalTime}
              />
              <InfoItem
                label="Giờ dự kiến rời"
                value={registration.expectedDepartureTime}
              />
              <InfoItem
                label="Kênh đăng ký"
                value={
                  registration.registrationChannel === 'ONLINE'
                    ? 'Trực tuyến'
                    : 'Đăng ký trực tiếp'
                }
              />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <Users className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">
                Thân nhân tham gia ({activeParticipants.length})
              </h2>
            </div>

            {activeParticipants.length === 0 ? (
              <p className="text-sm text-slate-500">
                Không có thông tin người tham gia.
              </p>
            ) : (
              <div className="space-y-4">
                {activeParticipants.map((participant) => {
                  const attendance = attendanceMap.get(
                    participant.participantId,
                  )
                  const state = getAttendanceState(attendance)

                  return (
                    <div
                      key={participant.participantId}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-800">
                              {participant.fullName}
                            </p>

                            {participant.representative && (
                              <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                                Người đại diện
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-slate-500">
                            {participant.relationshipType || 'Chưa rõ quan hệ'}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${state.style}`}
                        >
                          {state.label}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <InfoItem
                          label="Số điện thoại"
                          value={participant.phone}
                        />
                        <InfoItem
                          label="Ngày sinh"
                          value={participant.dateOfBirth}
                        />
                        <InfoItem
                          label="Loại giấy tờ"
                          value={participant.identityDocumentType}
                        />
                        <InfoItem
                          label="Số giấy tờ"
                          value={participant.identityDocumentNumber}
                        />
                      </div>

                      <p className="mt-4 text-xs text-slate-500">
                        {state.description}
                      </p>

                      <AttendanceTimeline attendance={attendance} />

                      {attendance?.notes && (
                        <div className="mt-3 rounded-lg bg-white p-3">
                          <InfoItem
                            label="Ghi chú điểm danh"
                            value={attendance.notes}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <FileText className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">Nội dung đăng ký</h2>
            </div>

            <InfoItem label="Mục đích thăm" value={registration.purpose} />

            <div className="mt-4">
              <InfoItem label="Ghi chú" value={registration.notes} />
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">
                Thân nhân đại diện
              </h2>
            </div>

            <InfoItem label="Họ và tên" value={registration.registrantName} />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Users className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">
                Tổng hợp tiếp nhận
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Tổng thân nhân</p>
                <p className="mt-1 text-2xl font-bold text-slate-800">
                  {activeParticipants.length}
                </p>
              </div>

              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Đã vào cổng</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {checkedInCount}
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-3">
                <p className="text-xs text-blue-700">Đã ra cổng</p>
                <p className="mt-1 text-2xl font-bold text-blue-700">
                  {checkedOutCount}
                </p>
              </div>

              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-xs text-amber-700">Chưa vào cổng</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {Math.max(activeParticipants.length - checkedInCount, 0)}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="text-blue-700" size={20} />
              <h2 className="font-bold text-slate-900">Theo dõi hồ sơ</h2>
            </div>

            <div className="space-y-4">
              <InfoItem
                label="Trạng thái hiện tại"
                value={
                  STATUS_LABELS[registration.status] ?? registration.status
                }
              />

              <InfoItem
                label="Ngày tạo"
                value={formatDateTime(registration.createdAt)}
              />

              <InfoItem
                label="Cập nhật lần cuối"
                value={formatDateTime(registration.updatedAt)}
              />

              {registration.returnReason && (
                <InfoItem
                  label="Lý do yêu cầu bổ sung"
                  value={registration.returnReason}
                />
              )}

              {registration.rejectionReason && (
                <InfoItem
                  label="Lý do từ chối"
                  value={registration.rejectionReason}
                />
              )}

              {registration.verificationNotes && (
                <InfoItem
                  label="Ghi chú xác minh"
                  value={registration.verificationNotes}
                />
              )}

              {registration.approvalNotes && (
                <InfoItem
                  label="Ghi chú phê duyệt"
                  value={registration.approvalNotes}
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
