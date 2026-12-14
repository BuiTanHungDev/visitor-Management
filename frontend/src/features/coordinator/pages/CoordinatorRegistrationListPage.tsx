
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  RefreshCw,
  Eye,
  LoaderCircle,
  ClipboardList,
  Users,
  LogIn,
  LogOut,
  Building2,
} from 'lucide-react'

import coordinatorService from '../service/coordinatorService'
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

function getAttendanceSummary(item: VisitRegistration) {
  const attendances = item.attendances ?? []
  const participants = item.participants ?? []

  const checkedIn = attendances.filter(
    (attendance) => Boolean(attendance.checkedInAt),
  ).length

  const checkedOut = attendances.filter(
    (attendance) => Boolean(attendance.gateExitConfirmedAt),
  ).length

  return {
    participants: participants.filter(
      (participant) => participant.status !== 'CANCELLED',
    ).length,
    checkedIn,
    checkedOut,
  }
}
function getSoldierUnitPath(item: VisitRegistration): string {
  const fullPath = item.soldierUnitFullPath?.trim()

  if (!fullPath) {
    return item.soldierUnitName || 'Chưa có thông tin đơn vị'
  }

  return fullPath
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join(' / ')
}
export default function CoordinatorRegistrationListPage() {
  const [registrations, setRegistrations] = useState<VisitRegistration[]>([])
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await coordinatorService.getRegistrations()
      setRegistrations(data)
    } catch (err) {
      console.error('Không thể tải danh sách đăng ký:', err)
      setError('Không thể tải danh sách đăng ký. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const filteredRegistrations = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase()

    return registrations.filter((item) => {
      const matchesKeyword =
        !normalizedKeyword ||
        [
          item.registrationCode,
          item.soldierName,
          item.registrantName,
          item.soldierUnitName,
        ].some((value) => value?.toLowerCase().includes(normalizedKeyword))

      const matchesStatus =
        statusFilter === 'ALL' || item.status === statusFilter

      const matchesDate =
        !dateFilter || item.visitDate === dateFilter

      return matchesKeyword && matchesStatus && matchesDate
    })
  }, [registrations, keyword, statusFilter, dateFilter])

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Danh sách đăng ký thăm khách
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Các hồ sơ thuộc phạm vi đơn vị được phân công quản lý.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Làm mới
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Mã đăng ký, quân nhân, thân nhân, đơn vị..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Tìm thấy {filteredRegistrations.length} / {registrations.length} hồ sơ
          </span>
          <button
            type="button"
            onClick={() => {
              setKeyword('')
              setStatusFilter('ALL')
              setDateFilter('')
            }}
            className="font-semibold text-blue-700 hover:underline"
          >
            Xóa bộ lọc
          </button>
        </div>
      </section>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border bg-white p-10 text-slate-500">
          <LoaderCircle size={20} className="animate-spin" />
          Đang tải danh sách...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
          <button
            onClick={() => void loadData()}
            className="ml-2 font-semibold underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {filteredRegistrations.length === 0 ? (
            <div className="flex flex-col items-center p-12 text-center">
              <ClipboardList size={36} className="text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">
                Không tìm thấy đăng ký
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Thử thay đổi từ khóa hoặc điều kiện lọc.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Mã đăng ký</th>
                    <th className="px-5 py-4">Quân nhân / Đơn vị</th>
                    <th className="px-5 py-4">Thân nhân đại diện</th>
                    <th className="px-5 py-4">Ngày thăm</th>
                    <th className="px-5 py-4">Thời gian</th>
                    <th className="px-5 py-4">Theo dõi thân nhân</th>
                    <th className="px-5 py-4">Trạng thái hồ sơ</th>
                    <th className="px-5 py-4 text-right">Chi tiết</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRegistrations.map((item) => {
                    const summary = getAttendanceSummary(item)

                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                          {item.registrationCode}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-800">
                            {item.soldierName}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.soldierRank || 'Quân nhân'}
                          </p>
                          <p className="mt-2 flex items-start gap-1 text-xs font-medium text-blue-700">
                            <Building2 size={13} className="mt-0.5 shrink-0" />
                            <span className="break-words">
                              {getSoldierUnitPath(item)}
                            </span>
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-700">
                          {item.registrantName}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          {item.visitDate}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {item.expectedArrivalTime} – {item.expectedDepartureTime}
                        </td>

                        <td className="px-5 py-4">
                          <div className="space-y-1.5 text-xs">
                            <p className="flex items-center gap-1.5 text-slate-700">
                              <Users size={14} />
                              {summary.participants} người đăng ký
                            </p>
                            <p className="flex items-center gap-1.5 text-emerald-700">
                              <LogIn size={14} />
                              {summary.checkedIn} đã vào cổng
                            </p>
                            <p className="flex items-center gap-1.5 text-blue-700">
                              <LogOut size={14} />
                              {summary.checkedOut} đã ra cổng
                            </p>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_STYLES[item.status] ??
                              'bg-slate-100 text-slate-700'
                              }`}
                          >
                            {STATUS_LABELS[item.status] ?? item.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/coordinator/registrations/${item.id}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-900"
                          >
                            <Eye size={16} />
                            Xem
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
