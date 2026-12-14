
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  CalendarDays,
  RefreshCw,
  ArrowRight,
  LoaderCircle,
  XCircle,
  Users,
  LogIn,
  LogOut,
  Building2,
  Network,
} from 'lucide-react'

import coordinatorService, {
  type OrganizationAssignment,
} from '../service/coordinatorService'
import type { VisitRegistration } from '../../registration/types/registration.types'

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

const UNIT_TYPE_LABELS: Record<string, string> = {
  REGIMENT: 'Trung đoàn',
  BATTALION: 'Tiểu đoàn',
  COMPANY: 'Đại đội',
  PLATOON: 'Trung đội',
  SECTION: 'Tiểu đội',
  GUN_CREW: 'Khẩu đội',
  DIRECT_UNIT: 'Đơn vị trực thuộc',
}

function getLocalDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getScopedSoldierUnitPath(
  registration: VisitRegistration,
  assignments: OrganizationAssignment[],
): string {
  const fullPath = registration.soldierUnitFullPath?.trim()

  if (!fullPath) {
    return registration.soldierUnitName || 'Chưa xác định đơn vị'
  }

  const unitSegments = fullPath
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)

  const activeAssignments = assignments.filter(
    (item) => item.status === 'ACTIVE',
  )

  if (activeAssignments.length === 0) {
    return unitSegments.join(' / ')
  }

  return unitSegments.join(' / ')
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string
  value: number
  description: string
  icon: typeof ClipboardList
  color: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

export default function CoordinatorDashboardPage() {
  const [registrations, setRegistrations] = useState<VisitRegistration[]>([])
  const [assignments, setAssignments] = useState<OrganizationAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [registrationData, assignmentData] = await Promise.all([
        coordinatorService.getRegistrations(),
        coordinatorService.getMyAssignments(),
      ])

      setRegistrations(registrationData)
      setAssignments(assignmentData)
    } catch (err) {
      console.error('Không thể tải dữ liệu Coordinator:', err)
      setError('Không thể tải dữ liệu tổng quan. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const statistics = useMemo(() => {
    const today = getLocalDateString()

    const pending = registrations.filter((item) =>
      ['SUBMITTED', 'UNDER_REVIEW'].includes(item.status),
    ).length

    const approved = registrations.filter(
      (item) => item.status === 'APPROVED',
    ).length

    const rejected = registrations.filter(
      (item) => item.status === 'REJECTED',
    ).length

    const todayCount = registrations.filter(
      (item) => item.visitDate === today,
    ).length

    const attendances = registrations.flatMap(
      (item) => item.attendances ?? [],
    )

    const checkedIn = attendances.filter(
      (item) => Boolean(item.checkedInAt),
    ).length

    const gateExitConfirmed = attendances.filter(
      (item) => Boolean(item.gateExitConfirmedAt),
    ).length

    const activeParticipants = registrations.reduce(
      (total, item) =>
        total +
        item.participants.filter(
          (participant) => participant.status !== 'CANCELLED',
        ).length,
      0,
    )

    return {
      pending,
      approved,
      rejected,
      todayCount,
      checkedIn,
      gateExitConfirmed,
      activeParticipants,
    }
  }, [registrations])

  const recentRegistrations = useMemo(
    () =>
      [...registrations]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [registrations],
  )

  const activeAssignments = useMemo(
    () => assignments.filter((item) => item.status === 'ACTIVE'),
    [assignments],
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-blue-950 to-blue-700 p-6 text-white shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-blue-200">
          KHU VỰC ĐẦU MỐI CÁC ĐƠN VỊ
        </p>

        <h1 className="mt-2 text-2xl font-bold">
          Tổng quan công tác thăm khách
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
          Theo dõi đăng ký thăm quân nhân, lịch thăm và tình hình khách
          vào cổng, ra cổng trong phạm vi được phân công.
        </p>
      </section>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border bg-white p-10 text-slate-500">
          <LoaderCircle className="animate-spin" size={20} />
          Đang tải dữ liệu...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">{error}</p>

          <button
            onClick={() => void loadData()}
            className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-700"
          >
            <RefreshCw size={16} />
            Thử tải lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <section>
            <div className="mb-3">
              <h2 className="font-bold text-slate-900">
                Đơn vị được phân công
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Danh sách đơn vị đang được tài khoản của bạn phụ trách.
              </p>
            </div>

            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white p-3 text-blue-700">
                  <Network size={22} />
                </div>
                <div>
                  <p className="text-sm text-blue-700">
                    Tổng số đơn vị đang phụ trách
                  </p>
                  <p className="text-2xl font-bold text-blue-950">
                    {activeAssignments.length}
                  </p>
                </div>
              </div>
            </div>

            {activeAssignments.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                Tài khoản hiện chưa được phân công đơn vị nào.
                Vui lòng liên hệ quản trị viên để được phân công.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {activeAssignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">
                          {assignment.organizationUnitName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Đơn vị: {assignment.organizationUnitCode}
                        </p>
                      </div>

                      <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                        <Building2 size={20} />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-500">
                        Loại đơn vị
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {UNIT_TYPE_LABELS[assignment.organizationUnitType]
                          ?? assignment.organizationUnitType}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3">
              <h2 className="font-bold text-slate-900">
                Tình hình đăng ký
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Thống kê hồ sơ trong phạm vi quản lý.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Tổng đăng ký"
                value={registrations.length}
                description="Tất cả trạng thái"
                icon={ClipboardList}
                color="bg-blue-50 text-blue-700"
              />

              <StatCard
                title="Chờ xử lý"
                value={statistics.pending}
                description="Chờ tiếp nhận hoặc đang xem xét"
                icon={Clock}
                color="bg-amber-50 text-amber-700"
              />

              <StatCard
                title="Đã phê duyệt"
                value={statistics.approved}
                description="Hồ sơ đã được phê duyệt"
                icon={CheckCircle2}
                color="bg-emerald-50 text-emerald-700"
              />

              <StatCard
                title="Lịch thăm hôm nay"
                value={statistics.todayCount}
                description="Theo ngày thăm khách"
                icon={CalendarDays}
                color="bg-violet-50 text-violet-700"
              />
            </div>
          </section>

          <section>
            <div className="mb-3">
              <h2 className="font-bold text-slate-900">
                Tình hình khách thăm
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Tổng hợp trạng thái vào cổng và ra cổng của các lượt thăm.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Tổng khách"
                value={statistics.activeParticipants}
                description="Người tham gia chưa bị hủy"
                icon={Users}
                color="bg-slate-100 text-slate-700"
              />

              <StatCard
                title="Đã vào cổng"
                value={statistics.checkedIn}
                description="Đã ghi nhận thời điểm vào"
                icon={LogIn}
                color="bg-emerald-50 text-emerald-700"
              />

              <StatCard
                title="Đã ra cổng"
                value={statistics.gateExitConfirmed}
                description="Đã được cán bộ cổng xác nhận"
                icon={LogOut}
                color="bg-blue-50 text-blue-700"
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-bold text-slate-900">
                  Đăng ký mới nhất
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Các hồ sơ mới được gửi trong phạm vi quản lý.
                </p>
              </div>

              <Link
                to="/coordinator/registrations"
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
              >
                Xem tất cả
                <ArrowRight size={16} />
              </Link>
            </div>

            {recentRegistrations.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Chưa có đăng ký thăm khách trong phạm vi quản lý.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentRegistrations.map((item) => (
                  <Link
                    key={item.id}
                    to={`/coordinator/registrations/${item.id}`}
                    className="flex flex-col justify-between gap-2 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.soldierName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.registrationCode} · {item.registrantName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        <span className="font-medium">Đơn vị:</span>{' '}
                        {getScopedSoldierUnitPath(item, activeAssignments)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Ngày thăm: {item.visitDate}
                        {' · '}
                        {item.expectedArrivalTime}
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                      {STATUS_LABELS[item.status] ?? item.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {statistics.rejected > 0 && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <XCircle size={16} />
              Có {statistics.rejected} hồ sơ đã bị từ chối.
            </p>
          )}
        </>
      )}
    </div>
  )
}
