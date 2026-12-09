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
  Clock,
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
    <div className="mx-auto w-full max-w-7xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      {/* Tiêu đề */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ClipboardList className="shrink-0 text-blue-600" size={24} />
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Quản lý hồ sơ thăm khách
            </h1>
          </div>

          <p className="mt-1.5 text-xs text-gray-500 sm:mt-2 sm:text-sm">
            {isApprovalQueue
              ? 'Danh sách hồ sơ đã được xác minh, đang chờ Chỉ huy xem xét phê duyệt.'
              : 'Tiếp nhận và xử lý hồ sơ đăng ký thăm khách của thân nhân quân nhân.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRegistrations()}
          disabled={loading}
          className="inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:py-2.5"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Hai nhóm công việc */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:grid-cols-2 sm:gap-3">
        <button
          type="button"
          onClick={() => handleQueueChange('REVIEW')}
          className={`flex min-h-[56px] items-center gap-3 rounded-lg px-3.5 py-3 text-left transition sm:px-4 sm:py-4 ${
            !isApprovalQueue
              ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <div
            className={`shrink-0 rounded-lg p-2 ${
              !isApprovalQueue ? 'bg-blue-100' : 'bg-gray-100'
            }`}
          >
            <ClipboardList size={20} className="sm:h-[22px] sm:w-[22px]" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold sm:text-base">
              Tiếp nhận, xác minh
            </p>
            <p className="mt-0.5 truncate text-xs text-gray-500 sm:mt-1">
              Hồ sơ mới gửi và đang xử lý
            </p>
          </div>

          {!isApprovalQueue && (
            <CheckCircle2 size={18} className="shrink-0 sm:h-5 sm:w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleQueueChange('APPROVAL')}
          className={`flex min-h-[56px] items-center gap-3 rounded-lg px-3.5 py-3 text-left transition sm:px-4 sm:py-4 ${
            isApprovalQueue
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <div
            className={`shrink-0 rounded-lg p-2 ${
              isApprovalQueue ? 'bg-indigo-100' : 'bg-gray-100'
            }`}
          >
            <ShieldCheck size={20} className="sm:h-[22px] sm:w-[22px]" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold sm:text-base">
              Chờ Chỉ huy phê duyệt
            </p>
            <p className="mt-0.5 truncate text-xs text-gray-500 sm:mt-1">
              Hồ sơ đã được xác minh
            </p>
          </div>

          {isApprovalQueue && (
            <CheckCircle2 size={18} className="shrink-0 sm:h-5 sm:w-5" />
          )}
        </button>
      </div>

      {/* Thống kê */}
      {isApprovalQueue ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-gray-500 sm:text-sm">
                Tổng hồ sơ chờ phê duyệt
              </p>
              <FileText
                className="shrink-0 text-indigo-600"
                size={20}
              />
            </div>

            <p className="mt-2 text-2xl font-bold text-indigo-600 sm:mt-3 sm:text-3xl">
              {registrations.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-gray-500 sm:text-sm">
                Hồ sơ đã xác minh
              </p>
              <CheckCircle2
                className="shrink-0 text-green-600"
                size={20}
              />
            </div>

            <p className="mt-2 text-2xl font-bold text-green-600 sm:mt-3 sm:text-3xl">
              {verifiedCount}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:col-span-1 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-gray-500 sm:text-sm">
                Tổng hồ sơ cần xử lý
              </p>
              <FileText className="shrink-0 text-blue-600" size={20} />
            </div>

            <p className="mt-2 text-2xl font-bold text-gray-900 sm:mt-3 sm:text-3xl">
              {registrations.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-gray-500 sm:text-sm">Chờ tiếp nhận</p>
              <CalendarDays
                className="shrink-0 text-blue-600"
                size={20}
              />
            </div>

            <p className="mt-2 text-2xl font-bold text-blue-600 sm:mt-3 sm:text-3xl">
              {submittedCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-gray-500 sm:text-sm">Đang xử lý</p>
              <ShieldCheck
                className="shrink-0 text-amber-600"
                size={20}
              />
            </div>

            <p className="mt-2 text-2xl font-bold text-amber-600 sm:mt-3 sm:text-3xl">
              {underReviewCount}
            </p>
          </div>
        </div>
      )}

      {/* Tìm kiếm và lọc */}
      <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px] sm:gap-4">
          <div className="relative min-w-0">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm mã hồ sơ, tên quân nhân hoặc thân nhân..."
              className="w-full min-w-0 rounded-lg border border-gray-300 py-2.5 pl-9 pr-3.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:pl-10 sm:pr-4"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
        <div className="break-words rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 sm:p-4 sm:text-sm">
          {error}
        </div>
      )}

      {/* Danh sách */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 className="text-sm font-semibold text-gray-900 sm:text-base">
            {isApprovalQueue
              ? 'Danh sách hồ sơ chờ phê duyệt'
              : 'Danh sách hồ sơ tiếp nhận'}
          </h2>

          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 sm:bg-transparent sm:p-0 sm:text-sm sm:font-normal sm:text-gray-500">
            {filteredRegistrations.length} hồ sơ
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center px-4 sm:min-h-64">
            <LoaderCircle className="h-7 w-7 animate-spin text-blue-600 sm:h-8 sm:w-8" />
            <span className="ml-3 text-xs text-gray-500 sm:text-sm">
              Đang tải danh sách hồ sơ...
            </span>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-4 py-8 text-center sm:min-h-64">
            <FileText className="mb-3 text-gray-300" size={40} />

            <p className="text-sm font-medium text-gray-700 sm:text-base">
              {error
                ? 'Không thể hiển thị danh sách hồ sơ'
                : registrations.length === 0
                  ? isApprovalQueue
                    ? 'Hiện chưa có hồ sơ chờ Chỉ huy phê duyệt'
                    : 'Hiện chưa có hồ sơ cần tiếp nhận'
                  : 'Không tìm thấy hồ sơ phù hợp'}
            </p>

            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              {error
                ? 'Vui lòng kiểm tra quyền truy cập hoặc thử tải lại.'
                : 'Thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc.'}
            </p>
          </div>
        ) : (
          <>
            {/* Giao diện máy tính */}
            <div className="hidden overflow-x-auto lg:block">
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
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-700">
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

                        <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                          {formatDate(registration.visitDate)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                          {formatTime(registration.expectedArrivalTime)}
                          {' - '}
                          {formatTime(registration.expectedDepartureTime)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right">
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

            {/* Giao diện điện thoại & máy tính bảng */}
            <div className="divide-y divide-gray-100 lg:hidden">
              {filteredRegistrations.map((registration) => {
                const status = getStatus(registration.status)

                return (
                  <Link
                    key={registration.id}
                    to={`/registrations/review/${registration.id}`}
                    className="block space-y-2.5 p-3.5 transition hover:bg-gray-50 active:bg-gray-100 sm:space-y-3 sm:p-4"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="break-all text-xs font-semibold text-blue-700 sm:text-sm">
                          {registration.registrationCode}
                        </p>
                        <p className="mt-1 break-words text-sm font-semibold text-gray-900 sm:text-base">
                          {registration.soldierName}
                        </p>
                        {registration.soldierRank && (
                          <p className="text-xs text-gray-500">
                            {registration.soldierRank}
                          </p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:px-3 sm:text-xs ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-600 sm:text-sm">
                      <User size={15} className="shrink-0 text-gray-400" />
                      <span className="truncate">
                        {registration.registrantName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 sm:text-sm">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays
                          size={14}
                          className="shrink-0 text-gray-400"
                        />
                        {formatDate(registration.visitDate)}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} className="shrink-0 text-gray-400" />
                        {formatTime(registration.expectedArrivalTime)}
                        {' - '}
                        {formatTime(registration.expectedDepartureTime)}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-1 pt-0.5 text-xs font-medium text-blue-700 sm:text-sm">
                      <span>
                        {isApprovalQueue
                          ? 'Xem và phê duyệt hồ sơ'
                          : 'Xem và xử lý hồ sơ'}
                      </span>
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