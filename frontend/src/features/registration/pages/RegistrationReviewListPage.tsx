
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  RefreshCw,
  LoaderCircle,
  FileText,
  CalendarDays,
  User,
  ShieldCheck,
  ChevronRight,
  ClipboardList,
  CheckCircle2,
} from 'lucide-react'

import registrationService from '../services/registrationService'
import type { VisitRegistration } from '../types/registration.types'

type QueueType = 'REVIEW' | 'APPROVAL'

function formatDate(value?: string | null) {
  if (!value) return 'Chưa có thông tin'

  const parts = value.split('-')

  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }

  return value
}

function formatTime(value?: string | null) {
  if (!value) return '--:--'
  return value.slice(0, 5)
}

function getStatus(status: string) {
  switch (status) {
    case 'SUBMITTED':
      return {
        label: 'Chờ tiếp nhận',
        className: 'bg-blue-100 text-blue-700',
      }

    case 'UNDER_REVIEW':
      return {
        label: 'Đang xử lý',
        className: 'bg-amber-100 text-amber-700',
      }

    case 'VERIFIED':
      return {
        label: 'Chờ Chỉ huy phê duyệt',
        className: 'bg-indigo-100 text-indigo-700',
      }

    default:
      return {
        label: status,
        className: 'bg-gray-100 text-gray-700',
      }
  }
}

export default function RegistrationReviewListPage() {
  const [registrations, setRegistrations] = useState<VisitRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [activeQueue, setActiveQueue] = useState<QueueType>('REVIEW')

  const isApprovalQueue = activeQueue === 'APPROVAL'

  const loadRegistrations = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = isApprovalQueue
        ? await registrationService.getPendingApproval()
        : await registrationService.getPendingReview()

      setRegistrations(data)
    } catch (err: any) {
      console.error('Không thể tải danh sách hồ sơ:', err)

      setError(
        err?.response?.data?.message ||
          'Không thể tải danh sách hồ sơ. Vui lòng thử lại.',
      )

      setRegistrations([])
    } finally {
      setLoading(false)
    }
  }, [isApprovalQueue])

  useEffect(() => {
    void loadRegistrations()
  }, [loadRegistrations])

  const handleQueueChange = (queue: QueueType) => {
    if (queue === activeQueue) return

    setActiveQueue(queue)
    setStatusFilter('ALL')
    setKeyword('')
  }

  const filteredRegistrations = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase()

    return registrations.filter((registration) => {
      const matchesKeyword =
        !normalizedKeyword ||
        registration.registrationCode.toLowerCase().includes(normalizedKeyword) ||
        registration.soldierName.toLowerCase().includes(normalizedKeyword) ||
        registration.registrantName.toLowerCase().includes(normalizedKeyword)

      const matchesStatus =
        statusFilter === 'ALL' ||
        registration.status === statusFilter

      return matchesKeyword && matchesStatus
    })
  }, [registrations, keyword, statusFilter])

  const submittedCount = registrations.filter(
    (item) => item.status === 'SUBMITTED',
  ).length

  const underReviewCount = registrations.filter(
    (item) => item.status === 'UNDER_REVIEW',
  ).length

  const verifiedCount = registrations.filter(
    (item) => item.status === 'VERIFIED',
  ).length

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      {/* Tiêu đề */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="text-blue-600" size={26} />
            <h1 className="text-2xl font-bold text-gray-900">
              Quản lý hồ sơ thăm khách
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500">
            {isApprovalQueue
              ? 'Danh sách hồ sơ đã được xác minh, đang chờ Chỉ huy xem xét phê duyệt.'
              : 'Tiếp nhận và xử lý hồ sơ đăng ký thăm khách của thân nhân quân nhân.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRegistrations()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Làm mới
        </button>
      </div>

      {/* Hai nhóm công việc */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleQueueChange('REVIEW')}
          className={`flex items-center gap-3 rounded-lg px-4 py-4 text-left transition ${
            !isApprovalQueue
              ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <div
            className={`rounded-lg p-2 ${
              !isApprovalQueue ? 'bg-blue-100' : 'bg-gray-100'
            }`}
          >
            <ClipboardList size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold">Tiếp nhận, xác minh</p>
            <p className="mt-1 text-xs text-gray-500">
              Hồ sơ mới gửi và đang xử lý
            </p>
          </div>

          {!isApprovalQueue && (
            <CheckCircle2 size={20} className="shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleQueueChange('APPROVAL')}
          className={`flex items-center gap-3 rounded-lg px-4 py-4 text-left transition ${
            isApprovalQueue
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <div
            className={`rounded-lg p-2 ${
              isApprovalQueue ? 'bg-indigo-100' : 'bg-gray-100'
            }`}
          >
            <ShieldCheck size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-semibold">Chờ Chỉ huy phê duyệt</p>
            <p className="mt-1 text-xs text-gray-500">
              Hồ sơ đã được xác minh
            </p>
          </div>

          {isApprovalQueue && (
            <CheckCircle2 size={20} className="shrink-0" />
          )}
        </button>
      </div>

      {/* Thống kê */}
      {isApprovalQueue ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Tổng hồ sơ chờ phê duyệt
              </p>
              <FileText className="text-indigo-600" size={22} />
            </div>

            <p className="mt-3 text-3xl font-bold text-indigo-600">
              {registrations.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Hồ sơ đã xác minh
              </p>
              <CheckCircle2 className="text-green-600" size={22} />
            </div>

            <p className="mt-3 text-3xl font-bold text-green-600">
              {verifiedCount}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Tổng hồ sơ cần xử lý</p>
              <FileText className="text-blue-600" size={22} />
            </div>

            <p className="mt-3 text-3xl font-bold text-gray-900">
              {registrations.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Chờ tiếp nhận</p>
              <CalendarDays className="text-blue-600" size={22} />
            </div>

            <p className="mt-3 text-3xl font-bold text-blue-600">
              {submittedCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Đang xử lý</p>
              <ShieldCheck className="text-amber-600" size={22} />
            </div>

            <p className="mt-3 text-3xl font-bold text-amber-600">
              {underReviewCount}
            </p>
          </div>
        </div>
      )}

      {/* Tìm kiếm và lọc */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm mã hồ sơ, tên quân nhân hoặc thân nhân..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">Tất cả trạng thái</option>

            {isApprovalQueue ? (
              <option value="VERIFIED">Chờ Chỉ huy phê duyệt</option>
            ) : (
              <>
                <option value="SUBMITTED">Chờ tiếp nhận</option>
                <option value="UNDER_REVIEW">Đang xử lý</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Thông báo lỗi */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Danh sách */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            {isApprovalQueue
              ? 'Danh sách hồ sơ chờ phê duyệt'
              : 'Danh sách hồ sơ tiếp nhận'}
          </h2>

          <span className="text-sm text-gray-500">
            {filteredRegistrations.length} hồ sơ
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-3 text-sm text-gray-500">
              Đang tải danh sách hồ sơ...
            </span>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <FileText className="mb-3 text-gray-300" size={42} />

            <p className="font-medium text-gray-700">
              {error
                ? 'Không thể hiển thị danh sách hồ sơ'
                : registrations.length === 0
                  ? isApprovalQueue
                    ? 'Hiện chưa có hồ sơ chờ Chỉ huy phê duyệt'
                    : 'Hiện chưa có hồ sơ cần tiếp nhận'
                  : 'Không tìm thấy hồ sơ phù hợp'}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {error
                ? 'Vui lòng kiểm tra quyền truy cập hoặc thử tải lại.'
                : 'Thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc.'}
            </p>
          </div>
        ) : (
          <>
            {/* Giao diện máy tính */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-5 py-3 font-medium">Mã hồ sơ</th>
                    <th className="px-5 py-3 font-medium">Quân nhân</th>
                    <th className="px-5 py-3 font-medium">Thân nhân đăng ký</th>
                    <th className="px-5 py-3 font-medium">Ngày thăm</th>
                    <th className="px-5 py-3 font-medium">Thời gian</th>
                    <th className="px-5 py-3 font-medium">Trạng thái</th>
                    <th className="px-5 py-3 text-right font-medium">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredRegistrations.map((registration) => {
                    const status = getStatus(registration.status)

                    return (
                      <tr
                        key={registration.id}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-5 py-4 font-semibold text-blue-700">
                          {registration.registrationCode}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-gray-900">
                            {registration.soldierName}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {registration.soldierRank || 'Chưa có cấp bậc'}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {registration.registrantName}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {formatDate(registration.visitDate)}
                        </td>

                        <td className="px-5 py-4 text-gray-700">
                          {formatTime(registration.expectedArrivalTime)}
                          {' - '}
                          {formatTime(registration.expectedDepartureTime)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/registrations/review/${registration.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 font-medium text-blue-700 hover:bg-blue-100"
                          >
                            {isApprovalQueue ? 'Xem và phê duyệt' : 'Xem hồ sơ'}
                            <ChevronRight size={16} />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Giao diện điện thoại */}
            <div className="divide-y divide-gray-100 md:hidden">
              {filteredRegistrations.map((registration) => {
                const status = getStatus(registration.status)

                return (
                  <Link
                    key={registration.id}
                    to={`/registrations/review/${registration.id}`}
                    className="block space-y-3 p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-blue-700">
                          {registration.registrationCode}
                        </p>
                        <p className="mt-1 font-medium text-gray-900">
                          {registration.soldierName}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User size={16} />
                      {registration.registrantName}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-sm text-gray-500">
                      <span>{formatDate(registration.visitDate)}</span>

                      <span>
                        {formatTime(registration.expectedArrivalTime)}
                        {' - '}
                        {formatTime(registration.expectedDepartureTime)}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-1 text-sm font-medium text-blue-700">
                      {isApprovalQueue
                        ? 'Xem và phê duyệt hồ sơ'
                        : 'Xem và xử lý hồ sơ'}
                      <ChevronRight size={16} />
                    </div>
                  </Link>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
